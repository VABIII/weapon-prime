using CableApi.Contracts;
using CableDatabase.Models;
using Microsoft.EntityFrameworkCore;

namespace CableApi.Services;

public class ModerationService(CableDbContext db)
{
    public async Task<(ModerationReportDto? Report, string? Error)> CreateReportAsync(
        Guid reporterUserId,
        CreateModerationReportDto request,
        CancellationToken cancellationToken = default)
    {
        var targetType = request.TargetType.Trim().ToLowerInvariant();
        if (targetType is not ("post" or "message"))
            return (null, "Unsupported target type.");

        if (targetType == "post")
        {
            var exists = await db.BoardPosts
                .AnyAsync(p => p.PostId == request.TargetId && !p.IsDeleted, cancellationToken);
            if (!exists)
                return (null, "Target post not found.");
        }

        if (targetType == "message")
        {
            var exists = await db.Messages
                .AnyAsync(m => m.MessageId == request.TargetId && !m.IsDeleted, cancellationToken);
            if (!exists)
                return (null, "Target message not found.");
        }

        var report = new ModerationReports
        {
            ReporterUserId = reporterUserId,
            TargetType = targetType,
            TargetId = request.TargetId,
            Reason = request.Reason?.Trim()
        };
        db.ModerationReports.Add(report);
        await db.SaveChangesAsync(cancellationToken);

        return (MapReport(report), null);
    }

    private static ModerationReportDto MapReport(ModerationReports report) => new()
    {
        ReportId = report.ReportId,
        TargetType = report.TargetType,
        TargetId = report.TargetId,
        Reason = report.Reason,
        Status = report.Status.ToString(),
        CreatedAt = report.CreatedAt
    };
}
