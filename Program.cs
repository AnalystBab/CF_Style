/*
 * ===================================================================
 * AI CONTEXT - DO NOT REMOVE OR MODIFY THIS SECTION
 * ===================================================================
 * 
 * PROJECT: Options Trading Platform
 * FILE: Program.cs
 * PURPOSE: Blazor Server application entry point
 * 
 * ARCHITECTURE LAYER: Admin Portal
 * 
 * DEPENDENCIES:
 *   - OptionsTradingPlatform.Core (references)
 *   - ASP.NET Core Blazor Server
 * 
 * USED BY:
 *   - Application startup
 * 
 * RELATED FILES:
 *   - Pages/*.razor (Blazor pages)
 *   - Services/*.cs (Services)
 * 
 * ===================================================================
 * END AI CONTEXT
 * ===================================================================
 */

using OptionsTradingPlatform.Core.Broker;
using OptionsTradingPlatform.Core.DSL;
using OptionsTradingPlatform.Data;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container
builder.Services.AddRazorPages();
builder.Services.AddServerSideBlazor();

// Register database (supports SQL Server, PostgreSQL, SQLite)
builder.Services.AddApplicationDbContext(builder.Configuration);

// Register core services
builder.Services.AddSingleton<IBrokerAdapterFactory, BrokerAdapterFactory>();
builder.Services.AddSingleton<TradingScriptEngine>(sp => 
    new TradingScriptEngine(sp.GetRequiredService<IBrokerAdapterFactory>()));

// Register scoped services
builder.Services.AddScoped<OptionsTradingPlatform.Data.Services.IStrategyService, 
    OptionsTradingPlatform.Data.Services.StrategyService>();

// Register background service (optional - for continuous strategy execution)
// builder.Services.AddHostedService<OptionsTradingPlatform.Admin.Services.BackgroundExecutionService>();

var app = builder.Build();

// Configure the HTTP request pipeline
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
    app.UseHsts();
}

// Only use HTTPS redirection in production
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}
app.UseStaticFiles();
app.UseRouting();

app.MapRazorPages();
app.MapBlazorHub();
app.MapFallbackToPage("/_Host");

// Ensure database is created (auto-creates tables on first run)
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    try
    {
        db.Database.EnsureCreated(); // Creates database and tables if they don't exist
    }
    catch (Exception ex)
    {
        // Log error but don't fail startup
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
        logger.LogWarning(ex, "Database initialization warning (may already exist)");
    }
}

app.Run();

