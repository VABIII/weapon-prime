import paramiko, re, sys
pw = sys.argv[1]
cmd = " ".join(sys.argv[2:])
c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect("192.168.40.186", username="vabiii", password=pw, look_for_keys=False, allow_agent=False)
esc = pw.replace("'", "'\\''")
cmd = re.sub(r"\bsudo\b", f"echo '{esc}' | sudo -S", cmd)
_, o, e = c.exec_command(cmd)
code = o.channel.recv_exit_status()
print(o.read().decode())
print(e.read().decode(), file=sys.stderr)
sys.exit(code)
