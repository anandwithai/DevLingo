// Injected only in the main frame. No cookies, account IDs or answers cross this boundary.
(() => {
  if (location.origin !== 'https://devlingo-daily.vercel.app' || location.pathname !== '/') return
  let last
  function report() {
    if (typeof accountAccess === 'undefined' || typeof authRequired === 'undefined' || !authRequired) return
    let value = null
    if (accountAccess && db && !loadError && today === date()) {
      const record = db.days[today]
      const required = dailyTopics().length
      const finished = record && !record.rounds ? required : Object.keys(dailyRounds()).length
      value = {day:today, streak:streak(), finished, required, complete:Boolean(record)}
    }
    const message = JSON.stringify(value)
    if (message !== last) {
      window.webkit.messageHandlers.progress.postMessage(message)
      last = message
    }
  }
  new MutationObserver(report).observe(document.querySelector('main'), { childList:true })
  document.addEventListener('visibilitychange', report)
  report()
})()
