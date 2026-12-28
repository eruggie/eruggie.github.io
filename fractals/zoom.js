const viewer = document.querySelector('#figure-viewer');

if (typeof viewer.showModal === 'function') {
  for (const button of document.querySelectorAll('.figure-zoom')) {
    button.disabled = false;
    button.addEventListener('click', () => {
      const image = button.querySelector('img');
      viewer.querySelector('img').replaceWith(image.cloneNode());
      viewer.showModal();
    });
  }

  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target.tagName === 'IMG') viewer.close();
  });
}
