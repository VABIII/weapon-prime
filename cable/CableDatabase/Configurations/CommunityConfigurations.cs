using CableDatabase.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CableDatabase.Configurations;

public class CommunityConfigurations
{
    public class BoardsConfiguration : IEntityTypeConfiguration<Boards>
    {
        public void Configure(EntityTypeBuilder<Boards> builder)
        {
            builder.HasIndex(b => new { b.ScopeType, b.VenueGuid })
                .IsUnique()
                .HasFilter("\"VenueGuid\" IS NOT NULL");
            builder.HasIndex(b => new { b.ScopeType, b.EventId })
                .IsUnique()
                .HasFilter("\"EventId\" IS NOT NULL");
        }
    }

    public class BoardPostsConfiguration : IEntityTypeConfiguration<BoardPosts>
    {
        public void Configure(EntityTypeBuilder<BoardPosts> builder)
        {
            builder.HasIndex(p => new { p.BoardId, p.CreatedAt });
            builder.HasOne(p => p.Board)
                .WithMany(b => b.Posts)
                .HasForeignKey(p => p.BoardId)
                .OnDelete(DeleteBehavior.Restrict);
            builder.HasOne(p => p.Author)
                .WithMany()
                .HasForeignKey(p => p.AuthorUserId)
                .OnDelete(DeleteBehavior.Restrict);
            builder.HasOne(p => p.ParentPost)
                .WithMany(p => p.Replies)
                .HasForeignKey(p => p.ParentPostId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }

    public class PostMediaConfiguration : IEntityTypeConfiguration<PostMedia>
    {
        public void Configure(EntityTypeBuilder<PostMedia> builder)
        {
            builder.HasIndex(m => m.PostId);
            builder.HasOne(m => m.Post)
                .WithMany(p => p.Media)
                .HasForeignKey(m => m.PostId)
                .OnDelete(DeleteBehavior.Restrict);
            builder.HasOne(m => m.UserMedia)
                .WithMany()
                .HasForeignKey(m => m.MediaId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }

    public class UserMediaConfiguration : IEntityTypeConfiguration<UserMedia>
    {
        public void Configure(EntityTypeBuilder<UserMedia> builder)
        {
            builder.HasIndex(m => m.UserId);
            builder.HasOne(m => m.User)
                .WithMany()
                .HasForeignKey(m => m.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }

    public class ModerationReportsConfiguration : IEntityTypeConfiguration<ModerationReports>
    {
        public void Configure(EntityTypeBuilder<ModerationReports> builder)
        {
            builder.HasIndex(r => r.Status);
            builder.HasIndex(r => new { r.TargetType, r.TargetId });
            builder.HasOne(r => r.Reporter)
                .WithMany()
                .HasForeignKey(r => r.ReporterUserId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }

    public class ConversationsConfiguration : IEntityTypeConfiguration<Conversations>
    {
        public void Configure(EntityTypeBuilder<Conversations> builder)
        {
            builder.HasIndex(c => c.Type);
            builder.HasIndex(c => c.CreatedAt);
        }
    }

    public class ConversationParticipantsConfiguration : IEntityTypeConfiguration<ConversationParticipants>
    {
        public void Configure(EntityTypeBuilder<ConversationParticipants> builder)
        {
            builder.HasIndex(p => p.UserId);
            builder.HasIndex(p => new { p.ConversationId, p.UserId }).IsUnique();
            builder.HasOne(p => p.Conversation)
                .WithMany(c => c.Participants)
                .HasForeignKey(p => p.ConversationId)
                .OnDelete(DeleteBehavior.Restrict);
            builder.HasOne(p => p.User)
                .WithMany()
                .HasForeignKey(p => p.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }

    public class MessagesConfiguration : IEntityTypeConfiguration<Messages>
    {
        public void Configure(EntityTypeBuilder<Messages> builder)
        {
            builder.HasIndex(m => new { m.ConversationId, m.CreatedAt });
            builder.HasOne(m => m.Conversation)
                .WithMany(c => c.Messages)
                .HasForeignKey(m => m.ConversationId)
                .OnDelete(DeleteBehavior.Restrict);
            builder.HasOne(m => m.Author)
                .WithMany()
                .HasForeignKey(m => m.AuthorUserId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }

    public class MessageMediaConfiguration : IEntityTypeConfiguration<MessageMedia>
    {
        public void Configure(EntityTypeBuilder<MessageMedia> builder)
        {
            builder.HasIndex(m => m.MessageId);
            builder.HasOne(m => m.Message)
                .WithMany(msg => msg.Media)
                .HasForeignKey(m => m.MessageId)
                .OnDelete(DeleteBehavior.Restrict);
            builder.HasOne(m => m.UserMedia)
                .WithMany()
                .HasForeignKey(m => m.MediaId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
