/* Display the dated Ukraine-only AP400 checkout snapshot only while valid. */
(function () {
  'use strict';
  const id = 'portable-power-station-uacs12';
  const ends = Date.parse('2026-12-13T23:00:00Z');
  const descriptions = {
    uk: 'Портативна зарядна станція CTOLITY AP400: 500 Вт, 345 Вт·год, акумулятор LiFePO₄. За описом продавця — чиста синусоїда. Розетка 220 В EU, USB-порти, дисплей і ручка. Варіант: AP400 500W / 220V EU PLUG.',
    pl: 'Przenośna stacja zasilania CTOLITY AP400: 500 W, 345 Wh, akumulator LiFePO₄. Według sprzedawcy: czysta sinusoida. Gniazdo 220 V EU, porty USB, wyświetlacz i uchwyt. Wariant: AP400 500W / 220V EU PLUG.'
  };
  window.shopProductOffer = {
    isAP400(product) { return product.id === id; },
    forDisplay(product, lang) {
      if (product.id !== id) return product;
      const display = { ...product, description: descriptions[lang] };
      if (lang === 'uk' && Date.now() < ends) {
        display.price_note = 'Ціна в кошику 11.12 для України з UACS12. Код до 01:00 14.12 за Києвом. Ціну та доставку перевір на AliExpress.';
      } else {
        display.price = null;
        display.price_old = null;
        display.price_note = '';
        display.promo_text = '';
        display.priceLabel = lang === 'pl' ? 'Sprawdź cenę na AliExpress' : 'Перевір ціну на AliExpress';
      }
      return display;
    },
    watchEnd(refresh) {
      function schedule() {
        const remaining = ends - Date.now();
        if (remaining > 0) setTimeout(schedule, Math.min(remaining, 2147483647));
        else refresh();
      }
      if (Date.now() < ends) schedule();
    }
  };
})();
