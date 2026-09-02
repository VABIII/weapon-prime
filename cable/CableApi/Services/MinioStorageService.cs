using CableApi.Auth;
using Microsoft.Extensions.Options;
using Minio;
using Minio.DataModel.Args;

namespace CableApi.Services;

public interface IMediaStorageService
{
    Task<string?> GetPresignedPutUrlAsync(string bucket, string objectKey, int expirySeconds, CancellationToken cancellationToken = default);
    Task<string?> GetPresignedGetUrlAsync(string bucket, string objectKey, int expirySeconds, CancellationToken cancellationToken = default);
    Task<bool> WriteObjectToAsync(string bucket, string objectKey, Stream destination, CancellationToken cancellationToken = default);
    Task EnsureBucketsAsync(CancellationToken cancellationToken = default);
}

public class MinioStorageService(IOptions<MinioOptions> options, ILogger<MinioStorageService> logger) : IMediaStorageService
{
    private readonly MinioOptions _options = options.Value;

    private IMinioClient? CreateClient()
    {
        if (string.IsNullOrWhiteSpace(_options.AccessKey) || string.IsNullOrWhiteSpace(_options.SecretKey))
            return null;

        return new MinioClient()
            .WithEndpoint(_options.Endpoint)
            .WithCredentials(_options.AccessKey, _options.SecretKey)
            .WithSSL(_options.UseSsl)
            .Build();
    }

    public async Task EnsureBucketsAsync(CancellationToken cancellationToken = default)
    {
        var client = CreateClient();
        if (client == null)
        {
            logger.LogWarning("MinIO credentials not configured; skipping bucket ensure.");
            return;
        }

        await EnsureBucketAsync(client, _options.PostersBucket, publicRead: true, cancellationToken);
        await EnsureBucketAsync(client, _options.UserMediaBucket, publicRead: false, cancellationToken);
    }

    public async Task<string?> GetPresignedPutUrlAsync(
        string bucket,
        string objectKey,
        int expirySeconds,
        CancellationToken cancellationToken = default)
    {
        var client = CreateClient();
        if (client == null)
            return null;

        var args = new PresignedPutObjectArgs()
            .WithBucket(bucket)
            .WithObject(objectKey)
            .WithExpiry(expirySeconds);
        return await client.PresignedPutObjectAsync(args);
    }

    public async Task<string?> GetPresignedGetUrlAsync(
        string bucket,
        string objectKey,
        int expirySeconds,
        CancellationToken cancellationToken = default)
    {
        var client = CreateClient();
        if (client == null)
            return null;

        var args = new PresignedGetObjectArgs()
            .WithBucket(bucket)
            .WithObject(objectKey)
            .WithExpiry(expirySeconds);
        return await client.PresignedGetObjectAsync(args);
    }

    public async Task<bool> WriteObjectToAsync(
        string bucket,
        string objectKey,
        Stream destination,
        CancellationToken cancellationToken = default)
    {
        var client = CreateClient();
        if (client == null)
            return false;

        var args = new GetObjectArgs()
            .WithBucket(bucket)
            .WithObject(objectKey)
            .WithCallbackStream(async (source, ct) =>
            {
                await source.CopyToAsync(destination, ct);
            });
        await client.GetObjectAsync(args, cancellationToken);
        return true;
    }

    private async Task EnsureBucketAsync(
        IMinioClient client,
        string bucket,
        bool publicRead,
        CancellationToken cancellationToken)
    {
        var existsArgs = new BucketExistsArgs().WithBucket(bucket);
        var exists = await client.BucketExistsAsync(existsArgs, cancellationToken);
        if (!exists)
        {
            await client.MakeBucketAsync(new MakeBucketArgs().WithBucket(bucket), cancellationToken);
            logger.LogInformation("Created MinIO bucket {Bucket}", bucket);
        }

        if (publicRead)
        {
            var policy = $$"""
                {
                  "Version": "2012-10-17",
                  "Statement": [{
                    "Effect": "Allow",
                    "Principal": {"AWS": ["*"]},
                    "Action": ["s3:GetObject"],
                    "Resource": ["arn:aws:s3:::{{bucket}}/*"]
                  }]
                }
                """;
            await client.SetPolicyAsync(new SetPolicyArgs().WithBucket(bucket).WithPolicy(policy), cancellationToken);
            logger.LogInformation("Applied public read policy on MinIO bucket {Bucket}", bucket);
        }
    }
}
