(function () {
  const DEFAULT_MANIFEST = "release.json";

  function $(sel) {
    return document.querySelector(sel);
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setHref(id, href) {
    const el = document.getElementById(id);
    if (el) el.href = href;
  }

  async function loadManifest() {
    const res = await fetch(DEFAULT_MANIFEST, { cache: "no-cache" });
    if (!res.ok) throw new Error("manifest");
    return res.json();
  }

  async function loadLatestFromGitHub(repo) {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) throw new Error("github");
    const data = await res.json();
    const asset =
      (data.assets || []).find((a) => a.name.endsWith(".dmg")) || (data.assets || [])[0];
    return {
      version: (data.tag_name || "").replace(/^v/, ""),
      released: (data.published_at || "").slice(0, 10),
      downloadUrl: asset ? asset.browser_download_url : data.html_url,
      releasePage: data.html_url,
      filename: asset ? asset.name : null,
    };
  }

  function applyManifest(m) {
    const version = m.version || "—";
    setText("dl-version", version);
    setText("dl-build", String(m.build ?? "—"));
    setText("dl-released", m.released || "—");
    setText("dl-macos", `macOS ${m.minMacOS || "14.0"}+`);
    setText("dl-arch", (m.architectures || ["arm64", "x86_64"]).join(", "));
    setText("dl-filename", m.filename || "—");
    setText("dl-sha256", m.sha256 || "—");
    setText("hero-version", `v${version}`);

    const repo = m.repository || "lomanoff/DiskCheck";
    const filename = m.releaseAssetName || m.filename || `DiskCheck-${version}.dmg`;
    const ghAsset = `https://github.com/${repo}/releases/latest/download/${encodeURIComponent(filename)}`;

    const dlPrimary = m.downloadUrl || ghAsset;
    setHref("btn-download", dlPrimary);
    setHref("btn-download-2", dlPrimary);
    setHref("btn-download-nav", dlPrimary);
    setHref("link-release", m.releasePage || `https://github.com/${repo}/releases`);

    const badge = $("#notarized-badge");
    if (badge) {
      badge.hidden = !m.notarized;
    }

    const verifyCmd = $("#verify-cmd");
    if (verifyCmd && m.sha256 && m.filename) {
      verifyCmd.textContent = [
        `shasum -a 256 ~/Downloads/${m.filename}`,
        `# ожидается: ${m.sha256}`,
        "",
        "hdiutil attach ~/Downloads/" + m.filename,
        "spctl -a -vv /Volumes/DiskCheck/DiskCheck.app",
        "# accepted · source=Notarized Developer ID",
      ].join("\n");
    }
  }

  async function init() {
    let manifest;
    try {
      manifest = await loadManifest();
    } catch {
      showError("Не удалось загрузить release.json — проверьте публикацию страницы.");
      return;
    }

    try {
      const live = await loadLatestFromGitHub(manifest.repository);
      if (live.version) manifest.version = live.version;
      if (live.released) manifest.released = live.released;
      if (live.downloadUrl) manifest.downloadUrl = live.downloadUrl;
      if (live.releasePage) manifest.releasePage = live.releasePage;
      if (live.filename) manifest.releaseAssetName = live.filename;
    } catch {
      /* офлайн или релиза ещё нет — остаёмся на manifest */
    }

    applyManifest(manifest);
  }

  function showError(msg) {
    const el = $("#load-error");
    if (el) {
      el.textContent = msg;
      el.classList.add("visible");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();