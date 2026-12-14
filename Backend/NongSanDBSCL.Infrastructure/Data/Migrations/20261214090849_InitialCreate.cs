using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NongSanDBSCL.Infrastructure.Data.Migrations;

/// <inheritdoc />
public partial class _20261214090849_InitialCreate : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Users",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Email = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: false),
                PasswordHash = table.Column<string>(type: "nvarchar(512)", maxLength: 512, nullable: false),
                FullName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                Phone = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                Role = table.Column<int>(type: "int", nullable: false),
                Status = table.Column<int>(type: "int", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Users", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "Cooperatives",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                OwnerUserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                Province = table.Column<int>(type: "int", nullable: false),
                Address = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Cooperatives", x => x.Id);
                table.ForeignKey(
                    name: "FK_Cooperatives_Users_OwnerUserId",
                    column: x => x.OwnerUserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Orders",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                CustomerId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                IdempotencyKey = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                ShippingAddress = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                Subtotal = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                ShippingFee = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                CommissionFee = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                Status = table.Column<int>(type: "int", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Orders", x => x.Id);
                table.ForeignKey(
                    name: "FK_Orders_Users_CustomerId",
                    column: x => x.CustomerId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Products",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                CooperativeId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                UnitPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                Unit = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                ApprovalStatus = table.Column<int>(type: "int", nullable: false),
                ApprovedByStaffId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                RejectReason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Products", x => x.Id);
                table.ForeignKey(
                    name: "FK_Products_Cooperatives_CooperativeId",
                    column: x => x.CooperativeId,
                    principalTable: "Cooperatives",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Products_Users_ApprovedByStaffId",
                    column: x => x.ApprovedByStaffId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Certifications",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                ProductId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Type = table.Column<int>(type: "int", nullable: false),
                CertificateNumber = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                ExpiresAt = table.Column<DateOnly>(type: "date", nullable: false),
                DocumentUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Certifications", x => x.Id);
                table.ForeignKey(
                    name: "FK_Certifications_Products_ProductId",
                    column: x => x.ProductId,
                    principalTable: "Products",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "HarvestBatches",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                ProductId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                BatchCode = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                Season = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                AvailableQuantity = table.Column<int>(type: "int", nullable: false),
                Status = table.Column<int>(type: "int", nullable: false),
                HarvestedAt = table.Column<DateOnly>(type: "date", nullable: true),
                QrCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                RecallReason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_HarvestBatches", x => x.Id);
                table.CheckConstraint("CK_HarvestBatches_AvailableQuantity", "[AvailableQuantity] >= 0");
                table.ForeignKey(
                    name: "FK_HarvestBatches_Products_ProductId",
                    column: x => x.ProductId,
                    principalTable: "Products",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Reviews",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                OrderId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                ProductId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                CustomerId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Rating = table.Column<int>(type: "int", nullable: false),
                Comment = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Reviews", x => x.Id);
                table.CheckConstraint("CK_Reviews_Rating", "[Rating] >= 1 AND [Rating] <= 5");
                table.ForeignKey(
                    name: "FK_Reviews_Orders_OrderId",
                    column: x => x.OrderId,
                    principalTable: "Orders",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Reviews_Products_ProductId",
                    column: x => x.ProductId,
                    principalTable: "Products",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Reviews_Users_CustomerId",
                    column: x => x.CustomerId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "CultivationLogs",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                BatchId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                ActivityType = table.Column<int>(type: "int", nullable: false),
                AppliedAt = table.Column<DateOnly>(type: "date", nullable: false),
                QuarantineDays = table.Column<int>(type: "int", nullable: false),
                Note = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                RecordedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_CultivationLogs", x => x.Id);
                table.CheckConstraint("CK_CultivationLogs_QuarantineDays", "[QuarantineDays] >= 0");
                table.ForeignKey(
                    name: "FK_CultivationLogs_HarvestBatches_BatchId",
                    column: x => x.BatchId,
                    principalTable: "HarvestBatches",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "OrderItems",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                BatchId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                ProductId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Quantity = table.Column<int>(type: "int", nullable: false),
                UnitPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                OrderId = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_OrderItems", x => x.Id);
                table.ForeignKey(
                    name: "FK_OrderItems_HarvestBatches_BatchId",
                    column: x => x.BatchId,
                    principalTable: "HarvestBatches",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_OrderItems_Orders_OrderId",
                    column: x => x.OrderId,
                    principalTable: "Orders",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_OrderItems_Products_ProductId",
                    column: x => x.ProductId,
                    principalTable: "Products",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "ViolationReports",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                ReporterUserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                CooperativeId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                BatchId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                Reason = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                Status = table.Column<int>(type: "int", nullable: false),
                HandledByStaffId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                ResolutionNote = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ViolationReports", x => x.Id);
                table.ForeignKey(
                    name: "FK_ViolationReports_Cooperatives_CooperativeId",
                    column: x => x.CooperativeId,
                    principalTable: "Cooperatives",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_ViolationReports_HarvestBatches_BatchId",
                    column: x => x.BatchId,
                    principalTable: "HarvestBatches",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_ViolationReports_Users_HandledByStaffId",
                    column: x => x.HandledByStaffId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_ViolationReports_Users_ReporterUserId",
                    column: x => x.ReporterUserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Certifications_ProductId",
            table: "Certifications",
            column: "ProductId");

        migrationBuilder.CreateIndex(
            name: "IX_Cooperatives_OwnerUserId",
            table: "Cooperatives",
            column: "OwnerUserId");

        migrationBuilder.CreateIndex(
            name: "IX_CultivationLogs_BatchId",
            table: "CultivationLogs",
            column: "BatchId");

        migrationBuilder.CreateIndex(
            name: "IX_HarvestBatches_BatchCode",
            table: "HarvestBatches",
            column: "BatchCode",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_HarvestBatches_ProductId",
            table: "HarvestBatches",
            column: "ProductId");

        migrationBuilder.CreateIndex(
            name: "IX_HarvestBatches_QrCode",
            table: "HarvestBatches",
            column: "QrCode",
            unique: true,
            filter: "[QrCode] IS NOT NULL");

        migrationBuilder.CreateIndex(
            name: "IX_OrderItems_BatchId",
            table: "OrderItems",
            column: "BatchId");

        migrationBuilder.CreateIndex(
            name: "IX_OrderItems_OrderId",
            table: "OrderItems",
            column: "OrderId");

        migrationBuilder.CreateIndex(
            name: "IX_OrderItems_ProductId",
            table: "OrderItems",
            column: "ProductId");

        migrationBuilder.CreateIndex(
            name: "IX_Orders_CustomerId_IdempotencyKey",
            table: "Orders",
            columns: new[] { "CustomerId", "IdempotencyKey" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Products_ApprovedByStaffId",
            table: "Products",
            column: "ApprovedByStaffId");

        migrationBuilder.CreateIndex(
            name: "IX_Products_CooperativeId",
            table: "Products",
            column: "CooperativeId");

        migrationBuilder.CreateIndex(
            name: "IX_Reviews_CustomerId",
            table: "Reviews",
            column: "CustomerId");

        migrationBuilder.CreateIndex(
            name: "IX_Reviews_OrderId_ProductId",
            table: "Reviews",
            columns: new[] { "OrderId", "ProductId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Reviews_ProductId",
            table: "Reviews",
            column: "ProductId");

        migrationBuilder.CreateIndex(
            name: "IX_Users_Email",
            table: "Users",
            column: "Email",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_ViolationReports_BatchId",
            table: "ViolationReports",
            column: "BatchId");

        migrationBuilder.CreateIndex(
            name: "IX_ViolationReports_CooperativeId",
            table: "ViolationReports",
            column: "CooperativeId");

        migrationBuilder.CreateIndex(
            name: "IX_ViolationReports_HandledByStaffId",
            table: "ViolationReports",
            column: "HandledByStaffId");

        migrationBuilder.CreateIndex(
            name: "IX_ViolationReports_ReporterUserId",
            table: "ViolationReports",
            column: "ReporterUserId");
        migrationBuilder.Sql("""
            CREATE TRIGGER TR_CultivationLogs_PreventModifyWhenSealed
            ON dbo.CultivationLogs
            AFTER UPDATE, DELETE
            AS
            BEGIN
                SET NOCOUNT ON;
                IF EXISTS (
                    SELECT 1
                    FROM deleted d
                    INNER JOIN dbo.HarvestBatches hb ON hb.Id = d.BatchId
                    WHERE hb.[Status] >= 3
                )
                BEGIN
                    THROW 50001, N'Lô hàng đã chốt thu hoạch, cấm sửa hoặc xóa nhật ký canh tác.', 1;
                END
            END;
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("DROP TRIGGER IF EXISTS dbo.TR_CultivationLogs_PreventModifyWhenSealed;");
        migrationBuilder.DropTable(
            name: "Certifications");

        migrationBuilder.DropTable(
            name: "CultivationLogs");

        migrationBuilder.DropTable(
            name: "OrderItems");

        migrationBuilder.DropTable(
            name: "Reviews");

        migrationBuilder.DropTable(
            name: "ViolationReports");

        migrationBuilder.DropTable(
            name: "Orders");

        migrationBuilder.DropTable(
            name: "HarvestBatches");

        migrationBuilder.DropTable(
            name: "Products");

        migrationBuilder.DropTable(
            name: "Cooperatives");

        migrationBuilder.DropTable(
            name: "Users");
    }
}
