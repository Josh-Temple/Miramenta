// The entire workbook remains readable and printable with scripting disabled.
for (const button of document.querySelectorAll('button[data-print]')) {
  button.hidden = false;
  button.addEventListener('click', () => {
    if (button.dataset.print === 'single') {
      button.closest('.page').classList.add('selected');
      document.body.classList.add('printing-one');
    }
    window.print();
  });
}
window.addEventListener('afterprint', () => {
  document.body.classList.remove('printing-one');
  document.querySelector('.selected')?.classList.remove('selected');
});
