#!/usr/bin/env python3
"""Deploy LAN test stack to weapon-x (Postgres, MinIO, CableMigrate, clm-cable-api.service, ufw).

Mercury is deployed separately — see docs/lan_backend_test_env_b116c45a.plan.md Phase 2b.

Password: WEAPONX_SSH_PASSWORD env or hosting/config/.ssh-deploy
"""

import argparse
import os
import re
import sys
import tarfile
import tempfile
from pathlib import Path

import paramiko

ROOT = Path(__file__).resolve().parents[2]
HOST = "192.168.40.186"
USER = "vabiii"
REMOTE_COMPOSE = "/srv/clm/prod/compose"


def load_password() -> str:
    if pw := os.environ.get("WEAPONX_SSH_PASSWORD"):
        return pw
    deploy_file = ROOT / "hosting" / "config" / ".ssh-deploy"
    if deploy_file.is_file():
        return deploy_file.read_text(encoding="utf-8").strip()
    raise SystemExit("Set WEAPONX_SSH_PASSWORD or create hosting/config/.ssh-deploy")


def connect(password: str) -> paramiko.SSHClient:
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    client.connect(HOST, username=USER, password=password, look_for_keys=False, allow_agent=False)
    return client


def run(client: paramiko.SSHClient, cmd: str, check: bool = True, sudo_password: str | None = None) -> tuple[int, str, str]:
    if sudo_password and "sudo" in cmd:
        escaped = sudo_password.replace("'", "'\\''")
        cmd = re.sub(r"\bsudo\b", f"echo '{escaped}' | sudo -S", cmd)
    _, stdout, stderr = client.exec_command(cmd)
    out = stdout.read().decode()
    err = stderr.read().decode()
    code = stdout.channel.recv_exit_status()
    if check and code != 0:
        raise RuntimeError(f"Command failed ({code}): {cmd}\n{out}\n{err}")
    return code, out, err


def sftp_put(client: paramiko.SSHClient, local: Path, remote: str) -> None:
    sftp = client.open_sftp()
    try:
        sftp.put(str(local), remote)
    finally:
        sftp.close()


def make_cable_tarball() -> Path:
    cable = ROOT / "cable"
    fd, name = tempfile.mkstemp(suffix=".tar.gz")
    os.close(fd)
    tmp = Path(name)
    with tarfile.open(tmp, "w:gz") as tar:
        for path in cable.rglob("*"):
            if not path.is_file():
                continue
            rel = path.relative_to(cable).as_posix()
            if any(part in ("bin", "obj", ".git") for part in path.parts):
                continue
            tar.add(path, arcname=f"cable/{rel}")
    return tmp


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--password", help="SSH password (overrides env/file)")
    args = parser.parse_args()
    password = args.password or load_password()

    compose_yml = ROOT / "hosting" / "docker-compose.prod.yml"
    env_prod = ROOT / "hosting" / "config" / ".env.prod"
    cable_env = ROOT / "hosting" / "config" / "cable-api.lan.env"

    for f in (compose_yml, env_prod, cable_env):
        if not f.is_file():
            raise SystemExit(f"Missing required file: {f}")

    print(f"Connecting to {USER}@{HOST}...")
    client = connect(password)

    pub_key = Path.home() / ".ssh" / "id_ed25519.pub"
    if pub_key.is_file():
        key_line = pub_key.read_text(encoding="utf-8").strip().replace("'", "'\\''")
        run(
            client,
            f"mkdir -p ~/.ssh && chmod 700 ~/.ssh && "
            f"grep -qF '{key_line[:50]}' ~/.ssh/authorized_keys 2>/dev/null || "
            f"echo '{key_line}' >> ~/.ssh/authorized_keys; chmod 600 ~/.ssh/authorized_keys",
            check=False,
        )

    run(client, f"mkdir -p {REMOTE_COMPOSE}/cable")

    print("Uploading compose and env files...")
    sftp_put(client, compose_yml, f"{REMOTE_COMPOSE}/docker-compose.prod.yml")
    sftp_put(client, env_prod, f"{REMOTE_COMPOSE}/.env")
    sftp_put(client, cable_env, f"{REMOTE_COMPOSE}/cable-api.lan.env")
    run(client, f"chmod 600 {REMOTE_COMPOSE}/.env {REMOTE_COMPOSE}/cable-api.lan.env")

    print("Uploading cable source tarball...")
    tarball = make_cable_tarball()
    try:
        remote_tar = f"{REMOTE_COMPOSE}/cable-src.tar.gz"
        sftp_put(client, tarball, remote_tar)
        run(client, f"cd {REMOTE_COMPOSE} && tar xzf cable-src.tar.gz && rm cable-src.tar.gz")
    finally:
        tarball.unlink(missing_ok=True)

    print("Starting Postgres + MinIO...")
    run(client, f"cd {REMOTE_COMPOSE} && docker compose -f docker-compose.prod.yml up -d", sudo_password=password)
    run(client, "docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'", sudo_password=password)

    print("Opening LAN firewall rules...")
    for port, comment in ((5265, "Cable API LAN"), (9000, "MinIO API LAN")):
        run(
            client,
            f"sudo ufw allow from 192.168.40.0/24 to any port {port} proto tcp comment '{comment}'",
            check=False,
            sudo_password=password,
        )
    run(client, "sudo ufw status", check=False, sudo_password=password)

    print("Checking dotnet SDK...")
    code, _, _ = run(client, "dotnet --version", check=False, sudo_password=password)
    if code != 0:
        print("Installing dotnet SDK...")
        run(
            client,
            "sudo apt-get update -qq && sudo DEBIAN_FRONTEND=noninteractive apt-get install -y dotnet-sdk-10.0",
            sudo_password=password,
        )

    print("Ensuring .NET 9 runtime (Cable targets net9.0)...")
    run(
        client,
        "curl -fsSL https://dot.net/v1/dotnet-install.sh -o /tmp/dotnet-install.sh && "
        "bash /tmp/dotnet-install.sh --runtime dotnet --channel 9.0 --install-dir $HOME/.dotnet && "
        "bash /tmp/dotnet-install.sh --runtime aspnetcore --channel 9.0 --install-dir $HOME/.dotnet",
        sudo_password=password,
    )
    dotnet_path = "export DOTNET_ROOT=$HOME/.dotnet && export PATH=$HOME/.dotnet:$PATH && "

    print("Running CableMigrate...")
    run(
        client,
        f"{dotnet_path}cd {REMOTE_COMPOSE}/cable && "
        f"$HOME/.dotnet/dotnet run --project CableMigrate/CableMigrate.csproj -- "
        f"-c 'Host=localhost;Port=5432;Database=cabledb;Username=vern;Password=marley81'",
        sudo_password=password,
    )

    print("Installing cable-api systemd unit...")
    unit = f"""[Unit]
Description=CLM Cable API (LAN test)
After=docker.service network-online.target
Wants=network-online.target

[Service]
Type=simple
User=vabiii
WorkingDirectory={REMOTE_COMPOSE}/cable
EnvironmentFile={REMOTE_COMPOSE}/cable-api.lan.env
Environment=DOTNET_ROOT=/home/vabiii/.dotnet
Environment=PATH=/home/vabiii/.dotnet:/usr/bin:/bin
Environment=DOTNET_USE_LAUNCH_SETTINGS=false
Environment=ASPNETCORE_URLS=http://0.0.0.0:5265
Environment=ASPNETCORE_ENVIRONMENT=Development
ExecStart=/home/vabiii/.dotnet/dotnet run --project CableApi/CableApi.csproj --no-launch-profile
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
"""
    run(client, f"cat > /tmp/clm-cable-api.service << 'EOF'\n{unit}EOF", sudo_password=password)
    run(client, "sudo mv /tmp/clm-cable-api.service /etc/systemd/system/clm-cable-api.service", sudo_password=password)
    run(
        client,
        "sudo systemctl daemon-reload && sudo systemctl enable --now clm-cable-api.service",
        sudo_password=password,
    )
    run(
        client,
        "sudo systemctl restart clm-cable-api.service",
        check=False,
        sudo_password=password,
    )
    run(
        client,
        "sleep 12 && curl -sf http://127.0.0.1:5265/api/health",
        check=False,
        sudo_password=password,
    )

    client.close()
    print("Deploy complete.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
