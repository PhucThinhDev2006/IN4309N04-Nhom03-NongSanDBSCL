using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NongSanDBSCL.Infrastructure.Data.Migrations;

/// <inheritdoc />
public partial class _20261214095903_AddAuthTokensToUser : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<DateTime>(
            name: "RefreshTokenExpiresAt",
            table: "Users",
            type: "datetime2",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "RefreshTokenHash",
            table: "Users",
            type: "nvarchar(max)",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "ResetTokenExpiresAt",
            table: "Users",
            type: "datetime2",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "ResetTokenHash",
            table: "Users",
            type: "nvarchar(max)",
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "RefreshTokenExpiresAt",
            table: "Users");

        migrationBuilder.DropColumn(
            name: "RefreshTokenHash",
            table: "Users");

        migrationBuilder.DropColumn(
            name: "ResetTokenExpiresAt",
            table: "Users");

        migrationBuilder.DropColumn(
            name: "ResetTokenHash",
            table: "Users");
    }
}
