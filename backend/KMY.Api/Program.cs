using System.Net;
using System.Threading.RateLimiting;
using KMY.Api.Services;
using Microsoft.AspNetCore.HttpOverrides;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

// Small request bodies only: the largest legitimate request is the terminal's JSON form.
builder.WebHost.ConfigureKestrel(k =>
{
    k.AddServerHeader = false;
    k.Limits.MaxRequestBodySize = 16 * 1024;
    k.Limits.MaxRequestHeadersTotalSize = 16 * 1024;
    k.Limits.RequestHeadersTimeout = TimeSpan.FromSeconds(15);
});

builder.Services.AddControllers()
    .AddJsonOptions(opts =>
    {
        opts.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        opts.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
    });

builder.Services.AddOpenApi();
// Bounded cache: every entry has Size = 1, so unique-parameter floods can't eat the Pi's RAM.
builder.Services.AddMemoryCache(o => o.SizeLimit = 2000);
builder.Services.AddHttpClient("yahoo", c =>
{
    c.Timeout = TimeSpan.FromSeconds(10);
    c.DefaultRequestHeaders.Add("User-Agent", "Mozilla/5.0");
});

builder.Services.AddSingleton<PythonBridgeService>();
builder.Services.AddScoped<TerminalService>();
builder.Services.AddScoped<CalendarService>();

// Only nginx on this machine may tell us the visitor's real IP (nginx gets it from
// Cloudflare's CF-Connecting-IP header). Anything else claiming to be a proxy is ignored.
builder.Services.Configure<ForwardedHeadersOptions>(o =>
{
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    o.ForwardLimit = 1;
    o.KnownProxies.Clear();
    o.KnownIPNetworks.Clear();
    o.KnownProxies.Add(IPAddress.Loopback);
    o.KnownProxies.Add(IPAddress.IPv6Loopback);
});

// Per-visitor rate limits (second layer behind Cloudflare and nginx).
static string ClientKey(HttpContext ctx) => ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown";

builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(ctx =>
        RateLimitPartition.GetFixedWindowLimiter(ClientKey(ctx), _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 120, Window = TimeSpan.FromMinutes(1), QueueLimit = 0,
        }));
    // Running the quant engine is the expensive call: 10 per visitor per 10 minutes.
    o.AddPolicy("signals", ctx =>
        RateLimitPartition.GetSlidingWindowLimiter(ClientKey(ctx), _ => new SlidingWindowRateLimiterOptions
        {
            PermitLimit = 10, Window = TimeSpan.FromMinutes(10), SegmentsPerWindow = 5, QueueLimit = 0,
        }));
    o.AddPolicy("quote", ctx =>
        RateLimitPartition.GetFixedWindowLimiter(ClientKey(ctx), _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 30, Window = TimeSpan.FromMinutes(1), QueueLimit = 0,
        }));
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("KMYPolicy", policy =>
    {
        var origins = new List<string> { "https://kmycapital.uk", "https://www.kmycapital.uk" };
        if (builder.Environment.IsDevelopment()) origins.Add("http://localhost:3000");
        policy.WithOrigins(origins.ToArray())
              .WithHeaders("Content-Type")
              .WithMethods("GET", "POST");
    });
});

var app = builder.Build();

app.UseForwardedHeaders();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}
else
{
    // Never send stack traces or exception text to visitors in production.
    app.UseExceptionHandler(e => e.Run(async ctx =>
    {
        ctx.Response.StatusCode = 500;
        await ctx.Response.WriteAsJsonAsync(new { message = "Internal error" });
    }));
}

app.Use(async (ctx, next) =>
{
    ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
    ctx.Response.Headers["Cache-Control"] = "no-store";
    await next();
});

app.UseCors("KMYPolicy");
app.UseRateLimiter();
app.MapControllers();

// Listen on localhost only: nginx is the only thing that should reach the API.
// ASPNETCORE_URLS (the "urls" setting) can override this.
app.Run(app.Configuration["urls"] ?? "http://127.0.0.1:5000");
