// Changes the shape of a table inside the text being edited on a slide. The
// table is plain DOM; after a change the editor reads it back as Markdown.

const cellOf = node => (node?.nodeType === 1 ? node : node?.parentElement)?.closest?.('td, th') || null;
const rowsOf = table => [...table.querySelectorAll('tr')];
const emptyCell = tag => { const cell = document.createElement(tag); cell.append(document.createElement('br')); return cell; };

export const tableCellAt = node => cellOf(node);

export function addRow(cell) {
    const row = cell.parentElement, table = row.closest('table');
    const added = document.createElement('tr');
    for (let index = 0; index < row.children.length; index += 1) added.append(emptyCell('td'));
    if (row.parentElement.tagName === 'THEAD') {
        const body = table.querySelector('tbody') || table.appendChild(document.createElement('tbody'));
        body.prepend(added);
    } else row.after(added);
    return added.children[cell.cellIndex] || added.firstElementChild;
}

export function removeRow(cell) {
    const row = cell.parentElement, table = row.closest('table');
    // The header row defines the table and the last body row keeps it usable.
    if (row.parentElement.tagName === 'THEAD' || rowsOf(table).length <= 2) return null;
    const next = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    return next?.children[cell.cellIndex] || null;
}

export function addColumn(cell) {
    const index = cell.cellIndex;
    let added = null;
    for (const row of rowsOf(cell.closest('table'))) {
        const fresh = emptyCell(row.parentElement.tagName === 'THEAD' ? 'th' : 'td');
        (row.children[index] || row.lastElementChild).after(fresh);
        if (row === cell.parentElement) added = fresh;
    }
    return added;
}

export function removeColumn(cell) {
    const index = cell.cellIndex, row = cell.parentElement;
    if (row.children.length <= 1) return null;
    for (const each of rowsOf(cell.closest('table'))) each.children[index]?.remove();
    return row.children[Math.min(index, row.children.length - 1)];
}

export const NEW_TABLE = '<table><thead><tr><th>Column 1</th><th>Column 2</th></tr></thead><tbody><tr><td>Text</td><td>Text</td></tr></tbody></table><p><br></p>';
