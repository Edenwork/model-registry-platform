function createListPagination(id, itemLabel, render) {
  const navigation = document.getElementById(id + '-pagination');
  const previous = document.getElementById(id + '-prev-page');
  const next = document.getElementById(id + '-next-page');
  const count = document.getElementById(id + '-count');
  const pageInfo = document.getElementById(id + '-page-info');
  const pageSize = 10;
  let page = 1;

  function visibleRows(rows, focusRow) {
    const index = rows.indexOf(focusRow);
    if (index >= 0) page = Math.floor(index / pageSize) + 1;
    const pageCount = Math.ceil(rows.length / pageSize);
    page = Math.min(Math.max(1, pageCount), Math.max(1, page));

    count.textContent = '共 ' + rows.length + ' 筆' + itemLabel;
    navigation.hidden = !pageCount;
    previous.disabled = page <= 1;
    next.disabled = page >= pageCount;
    pageInfo.textContent = pageCount ? '第 ' + page + ' 頁，共 ' + pageCount + ' 頁' : '';

    const start = (page - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }

  for (const [button, direction, fallback] of [[previous, -1, next], [next, 1, previous]]) {
    button.addEventListener('click', () => {
      if (button.disabled) return;
      page += direction;
      render();
      if (button.disabled) fallback.focus();
    });
  }

  return {
    visibleRows,
    reset() {
      page = 1;
      render();
    }
  };
}
