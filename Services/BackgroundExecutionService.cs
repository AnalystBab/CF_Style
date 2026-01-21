/*
 * ===================================================================
 * AI CONTEXT - DO NOT REMOVE OR MODIFY THIS SECTION
 * ===================================================================
 * 
 * PROJECT: Options Trading Platform
 * FILE: BackgroundExecutionService.cs
 * PURPOSE: Background service to execute strategies continuously
 * 
 * ARCHITECTURE LAYER: Services
 * 
 * DEPENDENCIES:
 *   - TradingScriptEngine
 *   - ApplicationDbContext
 * 
 * USED BY:
 *   - Application startup (runs in background)
 * 
 * RELATED FILES:
 *   - TradingScriptEngine.cs
 *   - ApplicationDbContext.cs
 * 
 * ===================================================================
 * END AI CONTEXT
 * ===================================================================
 */

using OptionsTradingPlatform.Core.DSL;
using OptionsTradingPlatform.Data;
using OptionsTradingPlatform.Data.Models;
using Microsoft.EntityFrameworkCore;

namespace OptionsTradingPlatform.Admin.Services
{
    public class BackgroundExecutionService : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<BackgroundExecutionService> _logger;

        public BackgroundExecutionService(
            IServiceProvider serviceProvider,
            ILogger<BackgroundExecutionService> logger)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    using var scope = _serviceProvider.CreateScope();
                    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                    var engine = scope.ServiceProvider.GetRequiredService<TradingScriptEngine>();

                    // Get active strategies
                    var activeStrategies = await db.Strategies
                        .Where(s => s.Status == "Active")
                        .ToListAsync(stoppingToken);

                    foreach (var strategy in activeStrategies)
                    {
                        try
                        {
                            // Execute strategy
                            var result = await engine.ExecuteAsync(strategy.XmlContent);
                            
                            if (result.Success)
                            {
                                _logger.LogInformation($"Strategy '{strategy.Name}' executed successfully");
                            }
                            else
                            {
                                _logger.LogWarning($"Strategy '{strategy.Name}' execution failed: {result.Message}");
                            }
                        }
                        catch (Exception ex)
                        {
                            _logger.LogError(ex, $"Error executing strategy '{strategy.Name}'");
                        }
                    }

                    // Wait 1 minute before next execution cycle
                    await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error in background execution service");
                    await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
                }
            }
        }
    }
}

