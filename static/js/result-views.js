/* Table views derive from the HTML tables, which remain the editable source of results. */
'use strict';

function createViewTabs(labels, panel, onSelect) {
    const tablist = document.createElement('div');
    tablist.className = 'view-tabs';
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-label', panel.getAttribute('aria-label'));
    const buttons = labels.map(function(label, index) {
        const button = document.createElement('button');
        button.type = 'button';
        button.id = panel.id + '-tab-' + index;
        button.textContent = label;
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-controls', panel.id);
        button.addEventListener('click', function() { select(index); });
        button.addEventListener('keydown', function(event) {
            let next = index;
            if (event.key === 'ArrowRight') next = (index + 1) % labels.length;
            else if (event.key === 'ArrowLeft') next = (index + labels.length - 1) % labels.length;
            else if (event.key === 'Home') next = 0;
            else if (event.key === 'End') next = labels.length - 1;
            else return;
            event.preventDefault();
            select(next);
            buttons[next].focus();
        });
        tablist.appendChild(button);
        return button;
    });
    function select(index) {
        buttons.forEach(function(button, position) {
            button.setAttribute('aria-selected', String(position === index));
            button.tabIndex = position === index ? 0 : -1;
        });
        panel.setAttribute('aria-labelledby', buttons[index].id);
        onSelect(index);
    }
    panel.setAttribute('role', 'tabpanel');
    panel.removeAttribute('aria-label');
    panel.tabIndex = 0;
    return {element: tablist, select: select};
}

function setupResultViews(table) {
    const modelHeaders = Array.from(table.tHead.rows[0].cells).slice(1);
    const models = modelHeaders.map(cell => cell.textContent.trim());
    const metricCount = Number(modelHeaders[0].colSpan);
    const metricHeaders = Array.from(table.tHead.rows[1].cells).slice(0, metricCount);
    const rows = Array.from(table.tBodies[0].rows).map(function(row) {
        return {label: row.cells[0].cloneNode(true), values: Array.from(row.cells).slice(1).map(cell => cell.cloneNode(true))};
    });
    const title = table.caption.textContent;
    const panel = table.parentElement;
    panel.id = table.id + '-panel';
    const controls = document.createElement('div');
    controls.className = 'result-controls';
    const metricLabel = document.createElement('label');
    metricLabel.className = 'metric-selector';
    metricLabel.textContent = 'Compare models by ';
    const metricSelect = document.createElement('select');
    metricSelect.setAttribute('aria-label', title + ' comparison metric');
    metricHeaders.forEach(function(header, index) {
        const option = document.createElement('option');
        option.value = index;
        option.textContent = header.textContent.trim();
        metricSelect.appendChild(option);
    });
    metricLabel.appendChild(metricSelect);
    let currentModel = 0;
    let comparing = false;
    const tabs = createViewTabs(models.concat('Compare models'), panel, function(index) {
        comparing = index === models.length;
        if (!comparing) currentModel = index;
        metricLabel.hidden = !comparing;
        render();
    });
    controls.append(tabs.element, metricLabel);
    panel.before(controls);

    function render() {
        table.caption.replaceChildren(document.createTextNode(title + ' · '));
        if (comparing) {
            metricHeaders[metricSelect.value].childNodes.forEach(node => table.caption.appendChild(node.cloneNode(true)));
        } else table.caption.appendChild(document.createTextNode(models[currentModel]));
        const head = document.createElement('thead');
        const headerRow = head.insertRow();
        const taskHeader = document.createElement('th');
        taskHeader.scope = 'col';
        taskHeader.textContent = 'Task';
        headerRow.appendChild(taskHeader);
        const headings = comparing ? models : metricHeaders;
        headings.forEach(function(heading, index) {
            const cell = document.createElement('th');
            cell.scope = 'col';
            if (comparing) cell.textContent = heading;
            else {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'metric-compare';
                button.innerHTML = heading.innerHTML;
                const metric = heading.textContent.trim().split(' ')[0];
                button.title = 'Compare models by ' + metric;
                button.setAttribute('aria-label', 'Compare models by ' + metric);
                button.addEventListener('click', function() {
                    metricSelect.value = index;
                    tabs.select(models.length);
                    metricSelect.focus();
                });
                cell.appendChild(button);
            }
            headerRow.appendChild(cell);
        });
        const body = document.createElement('tbody');
        rows.forEach(function(row, rowIndex) {
            const tr = body.insertRow();
            tr.appendChild(row.label.cloneNode(true));
            if (rowIndex === rows.length - 1) tr.classList.add('has-text-weight-bold');
            const columns = comparing ? models.length : metricCount;
            for (let column = 0; column < columns; column++) {
                const modelIndex = comparing ? column : currentModel;
                const metricIndex = comparing ? Number(metricSelect.value) : column;
                const cell = row.values[modelIndex * metricCount + metricIndex].cloneNode(true);
                tr.appendChild(cell);
            }
        });
        table.tHead.replaceWith(head);
        table.tBodies[0].replaceWith(body);
    }
    metricSelect.addEventListener('change', render);
    table.classList.add('filtered-results');
    tabs.select(models.length);
}

function setupTeamTabs() {
    const tables = ['heterogeneous-results-1', 'heterogeneous-results-2'].map(id => document.getElementById(id));
    tables.forEach(table => table.classList.add('filtered-results'));
    const panels = tables.map(table => table.parentElement);
    const container = document.createElement('div');
    container.id = 'heterogeneous-team-panel';
    container.setAttribute('aria-label', 'Heterogeneous-policy team');
    panels[0].before(container);
    panels.forEach(panel => container.appendChild(panel));
    const tabs = createViewTabs(tables.map(table => table.caption.textContent.trim()), container, function(index) {
        panels.forEach(function(panel, position) { panel.hidden = index !== position; });
    });
    container.before(tabs.element);
    tabs.select(0);
}

document.addEventListener('DOMContentLoaded', function() {
    setupResultViews(document.getElementById('collaborative-results'));
    setupTeamTabs();
});
