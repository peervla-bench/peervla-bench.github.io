'use strict';

document.addEventListener('DOMContentLoaded', function() {
    const catalog = document.getElementById('task-catalog');
    const definitions = document.getElementById('taxonomy-definitions');
    const dialog = document.getElementById('task-dialog');
    if (!catalog || !definitions || !dialog || typeof dialog.showModal !== 'function') return;

    const taskContent = dialog.querySelector('.task-dialog-content');
    const termContent = dialog.querySelector('.taxonomy-dialog-content');
    const backButton = dialog.querySelector('.back-to-task');
    let opener = null;
    let termLink = null;
    let taskScroll = 0;

    function pauseTaskMedia() {
        taskContent.querySelectorAll('video').forEach(video => video.pause());
    }

    function displayContent(container, source) {
        const article = source.cloneNode(true);
        article.removeAttribute('id');
        container.replaceChildren(article);
        const title = article.querySelector('h4');
        const previousTitle = dialog.querySelector('#task-dialog-title');
        if (previousTitle) previousTitle.removeAttribute('id');
        title.id = 'task-dialog-title';
        title.tabIndex = -1;
        return title;
    }

    function openDialog(link) {
        if (dialog.open) return;
        opener = link;
        document.documentElement.classList.add('dialog-open');
        dialog.showModal();
    }

    function showTask(link, source) {
        pauseTaskMedia();
        termContent.replaceChildren();
        termContent.hidden = true;
        taskContent.hidden = false;
        backButton.hidden = true;
        termLink = null;
        const title = displayContent(taskContent, source);
        const video = taskContent.querySelector('video');
        if (video) {
            video.preload = 'metadata';
            video.load();
        }
        openDialog(link);
        dialog.scrollTop = 0;
        title.focus({preventScroll: true});
    }

    function showDefinition(link, source) {
        const fromTask = dialog.open && taskContent.contains(link);
        if (fromTask) {
            termLink = link;
            taskScroll = dialog.scrollTop;
            pauseTaskMedia();
        } else {
            taskContent.replaceChildren();
            termLink = null;
        }
        taskContent.hidden = true;
        termContent.hidden = false;
        backButton.hidden = !fromTask;
        const title = displayContent(termContent, source);
        openDialog(link);
        dialog.scrollTop = 0;
        title.focus({preventScroll: true});
    }

    document.addEventListener('click', function(event) {
        const link = event.target.closest('a.task-link, a[data-related-task], a[data-definition]');
        if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const source = document.getElementById(link.hash.slice(1));
        if (!source) return;
        event.preventDefault();
        if (link.hasAttribute('data-definition')) showDefinition(link, source);
        else showTask(link, source);
    });

    backButton.addEventListener('click', function() {
        termContent.replaceChildren();
        termContent.hidden = true;
        taskContent.hidden = false;
        backButton.hidden = true;
        taskContent.querySelector('h4').id = 'task-dialog-title';
        dialog.scrollTop = taskScroll;
        if (termLink) termLink.focus({preventScroll: true});
        termLink = null;
    });

    dialog.querySelector('.dialog-close').addEventListener('click', function() { dialog.close(); });
    dialog.addEventListener('click', function(event) {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        const outside = event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom;
        if (outside) dialog.close();
    });
    dialog.addEventListener('close', function() {
        pauseTaskMedia();
        document.documentElement.classList.remove('dialog-open');
        taskContent.replaceChildren();
        termContent.replaceChildren();
        if (opener) opener.focus({preventScroll: true});
        opener = null;
        termLink = null;
    });
    catalog.hidden = true;
    definitions.hidden = true;

    // Open a task or definition when following a direct link to its detail.
    function openLinkedDetail() {
        const source = document.getElementById(location.hash.slice(1));
        if (!source || (!catalog.contains(source) && !definitions.contains(source))) {
            if (dialog.open) dialog.close();
            return;
        }
        const link = Array.from(document.querySelectorAll('a.task-link, a[data-definition]'))
            .find(candidate => candidate.hash === location.hash &&
                !catalog.contains(candidate) && !definitions.contains(candidate));
        if (link) {
            const disclosure = link.closest('details');
            if (disclosure) disclosure.open = true;
            link.scrollIntoView({block: 'center'});
            if (definitions.contains(source)) showDefinition(link, source);
            else showTask(link, source);
        }
    }
    window.addEventListener('hashchange', openLinkedDetail);
    openLinkedDetail();
});
