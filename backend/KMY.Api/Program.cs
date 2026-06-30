using KMY.Api.Services;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(opts =>
    {
        opts.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        opts.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddMemoryCache();
builder.Services.AddHttpClient();

// Register services
builder.Services.AddSingleton<PythonBridgeService>();
builder.Services.AddScoped<TerminalService>();
builder.Services.AddScoped<CalendarService>();

// CORS — allow Next.js dev + production domain
builder.Services.AddCors(options =>
{
    options.AddPolicy("KMYPolicy", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:3000",
                "https://kmycapital.uk",
                "https://www.kmycapital.uk"
            )
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("KMYPolicy");
app.UseAuthorization();
app.MapControllers();
app.Run("http://0.0.0.0:5000");