import setupProxy from './setupProxy';

test('only the shared API prefix is forwarded to the backend', () => {
  const app = { use: jest.fn() };

  setupProxy(app);

  expect(app.use).toHaveBeenCalledTimes(1);
  expect(app.use).toHaveBeenCalledWith('/api', expect.any(Function));
});
