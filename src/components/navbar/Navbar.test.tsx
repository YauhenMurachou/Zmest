import { configureStore } from '@reduxjs/toolkit';
import { screen, within } from '@testing-library/react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';

import 'src/i18n';

import Navbar from './Navbar';

test('links to the signed-in profile and the supported sections', async () => {
  const store = configureStore({ reducer: () => ({ auth: { userId: 7 } }) });
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);

  try {
    root.render(
      <Provider store={store}>
        <MemoryRouter>
          <Navbar />
        </MemoryRouter>
      </Provider>
    );

    const navigation = await screen.findByRole('navigation');
    const links = within(navigation).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/Profile/7',
      '/Dialogs',
      '/Settings',
      '/Users',
      '/Friends',
      '/Chat',
    ]);
  } finally {
    root.unmount();
    container.remove();
  }
});
