namespace KMY.Api.Services;

/// <summary>
/// Resolves file locations relative to where the app is deployed, so the API
/// works wherever the repo is checked out (e.g. /home/rasp/kmy) without
/// hardcoded absolute paths.
///
/// Layout assumed (the repo layout):
///   &lt;repo&gt;/backend/KMY.Api        ← ContentRootPath (systemd WorkingDirectory)
///   &lt;repo&gt;/backend/KMY.Api/myenv  ← optional Python virtualenv
///   &lt;repo&gt;/backend/quant          ← Python scripts + calendar cache
///
/// Any value in appsettings.json / environment still wins, but if it points at a
/// file that does not exist we log a warning and fall back to the repo default
/// instead of failing every request.
/// </summary>
public static class AppPaths
{
    public static string QuantDir(IHostEnvironment env) =>
        Path.GetFullPath(Path.Combine(env.ContentRootPath, "..", "quant"));

    /// <summary>Configured path if it exists, otherwise the default under backend/quant.</summary>
    public static string ResolveFile(IConfiguration cfg, IHostEnvironment env, ILogger log,
                                     string configKey, string defaultFileName, bool mustExist = true)
    {
        var fallback   = Path.Combine(QuantDir(env), defaultFileName);
        var configured = cfg[configKey];

        if (string.IsNullOrWhiteSpace(configured))
            return fallback;

        // Relative config values are taken relative to the content root.
        var full = Path.IsPathRooted(configured)
            ? configured
            : Path.GetFullPath(Path.Combine(env.ContentRootPath, configured));

        if (!mustExist || File.Exists(full))
            return full;

        log.LogWarning("{Key} points to {Configured}, which does not exist. Using {Fallback} instead. " +
                       "Remove or fix {Key} in appsettings.json.", configKey, full, fallback, configKey);
        return fallback;
    }

    /// <summary>
    /// Configured Python if set; else the repo virtualenv (backend/KMY.Api/myenv) if present;
    /// else python3 from PATH.
    /// </summary>
    public static string ResolvePython(IConfiguration cfg, IHostEnvironment env, ILogger log)
    {
        var configured = cfg["Python:Executable"];
        if (!string.IsNullOrWhiteSpace(configured))
        {
            // A bare command name (python3) is looked up on PATH by the OS.
            if (!configured.Contains('/') || File.Exists(configured))
                return configured;
            log.LogWarning("Python:Executable points to {Path}, which does not exist. Falling back.", configured);
        }

        foreach (var venv in new[] { "myenv", "venv", ".venv" })
        {
            foreach (var exe in new[] { "python", "python3" })
            {
                var py = Path.Combine(env.ContentRootPath, venv, "bin", exe);
                if (File.Exists(py)) return py;
            }
        }
        return "python3";
    }
}
