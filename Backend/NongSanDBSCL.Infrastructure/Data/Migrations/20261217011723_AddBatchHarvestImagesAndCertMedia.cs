using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NongSanDBSCL.Infrastructure.Data.Migrations;

/// <inheritdoc />
public partial class _20261217011723_AddBatchHarvestImagesAndCertMedia : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "HarvestImagesJson",
            table: "HarvestBatches",
            type: "nvarchar(max)",
            nullable: true);

        migrationBuilder.AlterColumn<string>(
            name: "DocumentUrl",
            table: "Certifications",
            type: "nvarchar(max)",
            nullable: false,
            oldClrType: typeof(string),
            oldType: "nvarchar(500)",
            oldMaxLength: 500);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "HarvestImagesJson",
            table: "HarvestBatches");

        migrationBuilder.AlterColumn<string>(
            name: "DocumentUrl",
            table: "Certifications",
            type: "nvarchar(500)",
            maxLength: 500,
            nullable: false,
            oldClrType: typeof(string),
            oldType: "nvarchar(max)");
    }
}
