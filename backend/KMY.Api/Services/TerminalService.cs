using KMY.Api.DTOs;

namespace KMY.Api.Services;

public class TerminalService
{
    private readonly PythonBridgeService _python;

    public TerminalService(PythonBridgeService python)
    {
        _python = python;
    }

    public Task<SignalResponse> GetSignalsAsync(SignalRequest req, CancellationToken ct = default)
        => _python.RunSignalsAsync(req, ct);
}
