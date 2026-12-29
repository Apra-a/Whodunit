using Microsoft.EntityFrameworkCore;
using Whodunit.Api.Models.Entities;

namespace Whodunit.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Case> Cases => Set<Case>();
    public DbSet<Message> Messages => Set<Message>();
    public DbSet<Result> Results => Set<Result>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>(e =>
        {
            e.HasIndex(u => u.Username).IsUnique();
            e.Property(u => u.Username).HasMaxLength(40).IsRequired();
        });

        b.Entity<Case>(e =>
        {
            e.Property(c => c.Theme).HasMaxLength(120);
            e.Property(c => c.Title).HasMaxLength(200);
            e.Property(c => c.Difficulty).HasConversion<string>();
            e.Property(c => c.Status).HasConversion<string>();
            e.HasOne(c => c.Owner).WithMany(u => u.Cases).HasForeignKey(c => c.OwnerId);
            e.HasIndex(c => new { c.OwnerId, c.CreatedAt });
        });

        b.Entity<Message>(e =>
        {
            e.Property(m => m.Role).HasConversion<string>();
            e.HasOne(m => m.Case).WithMany(c => c.Messages).HasForeignKey(m => m.CaseId);
            e.HasIndex(m => new { m.CaseId, m.SuspectId });
        });

        b.Entity<Result>(e =>
        {
            e.HasOne(r => r.Case).WithOne(c => c.Result).HasForeignKey<Result>(r => r.CaseId);
            e.HasOne(r => r.User).WithMany().HasForeignKey(r => r.UserId);
            e.HasIndex(r => r.CaseId).IsUnique();
        });
    }
}
