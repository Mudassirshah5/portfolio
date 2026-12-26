// Optional fast path. Scheduled checks also cover missed dispatches.
module.exports = async function publish(env, state) {
  if (state.revision !== state.publicRevision || !env.PAGES_DISPATCH_TOKEN)
    return;
  try {
    const response = await fetch(
      "https://api.github.com/repos/Mudassirshah5/portfolio/actions/workflows/pages.yml/dispatches",
      {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(6000),
        headers: {
          Authorization: "Bearer " + env.PAGES_DISPATCH_TOKEN,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ref: "main" }),
      },
    );
    if (!response.ok) throw Error();
  } catch {
    console.warn(
      "Static deployment request failed. Scheduled sync will retry.",
    );
  }
};
