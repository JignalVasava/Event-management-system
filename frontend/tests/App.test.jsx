import { render, screen } from '@testing-library/react';
import App from '../src/App.jsx';

describe('App foundation', () => {
  it('renders the SPARK brand title', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /SPARK\./i })).toBeInTheDocument();
  });
});
