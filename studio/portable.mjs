// The address mirrors only the validated numeric shot. No notes or observed
// values cross this boundary, and downloaded files never rewrite their path.
export function portable(offline) {
  const label = document.getElementById('continuity');
  let original, downloaded;
  function show(code) {
    if (!code) {
      label.textContent = '入力を確認中。最後に有効だった条件を保持しています。';
      return;
    }
    // A fragment can override the shot embedded in a downloaded HTML.
    // Treat only the embedded default as the saved state in that case.
    if (original === undefined) {
      const embedded = offline && location.hash && JSON.parse(document.getElementById('preset').textContent);
      original = embedded || (offline && location.hash ? null : code);
    }
    let reflected = false;
    if (!offline && /^https?:$/.test(location.protocol)) {
      try {
        const hash = '#' + code;
        if (location.hash !== hash) history.replaceState(history.state, '', hash);
        reflected = location.hash === hash;
      } catch {}
    }
    const saved = downloaded === code || (offline && original === code);
    label.textContent =
      (saved ? '設定入りHTMLと同じ条件・コマです。' : code === original ? '' : '変更あり・HTML未保存。') +
      (reflected
        ? '再読み込みで条件とコマを復元します。'
        : saved
          ? ''
          : '条件とコマを残すには設定入りHTMLを保存してください。') +
      ' 測定値やメモは含みません。';
  }
  return {
    show,
    exported(code) {
      downloaded = code;
      show(code);
    },
  };
}
export function annotation(id) {
  return document.getElementById('includeNotes').checked ? document.getElementById(id).value.trim() : '';
}
