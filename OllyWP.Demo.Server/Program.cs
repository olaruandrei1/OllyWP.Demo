using OllyWP.Core;
using OllyWP.Core.Domain.Entities;
using System.Collections.Concurrent;

var builder = WebApplication.CreateBuilder(args);

var vapidKeys = OllyWp.GenerateVapidKeys("mailto:development@andreiolaru.com");

Console.WriteLine($"Public Key: {vapidKeys.PublicKey}");
Console.WriteLine($"Private Key: {vapidKeys.PrivateKey}");

OllyWp.Initialize(
    publicKey: vapidKeys.PublicKey,
    privateKey: vapidKeys.PrivateKey,
    subject: "mailto:development@andreiolaru.com"
);

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

var app = builder.Build();

app.UseCors();
app.UseDefaultFiles();
app.UseStaticFiles();

var subscriptions = new ConcurrentBag<OllyRecipient>();

app.MapGet("/api/vapid-public-key", () =>
{
    return Results.Ok(new { publicKey = vapidKeys.PublicKey });
});


app.MapPost("/api/subscribe", (PushSubscriptionDto subscription) =>
{
    var recipient = new OllyRecipient
    {
        Endpoint = subscription.Endpoint,
        P256dh = subscription.Keys.P256dh,
        Auth = subscription.Keys.Auth
    };

    subscriptions.Add(recipient);

    return Results.Ok(new { message = "Subscription saved" });
});

app.MapPost("/api/send-test", async () =>
{
    if (!subscriptions.Any())
        return Results.BadRequest("No subscriptions available");

    var payload = new OllyPayload
    {
        Title = "Hello from OllyWP!",
        Message = "This is a test notification from your .NET app",
        Icon = "https://api.nuget.org/v3-flatcontainer/ollywp.core/1.0.0/icon",
        Url = "https://github.com/olaruandrei1/OllyWP.Core"
    };

    var response = await OllyWp.DoIt()
        .WithPayload(payload)
        .WithRecipients(subscriptions.ToList())
        .GibMeLogs()
        .AndSendIt();

    return Results.Ok(new
    {
        success = response.Success,
        delivered = response.SuccessfulDeliveries,
        total = response.TotalRecipients
    });
});

app.MapFallbackToFile("/index.html");

app.Run();

record PushSubscriptionDto(string Endpoint, KeysDto Keys);
record KeysDto(string P256dh, string Auth);