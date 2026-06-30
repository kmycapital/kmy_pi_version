import type { Metadata } from 'next';
import TerminalPage from '@/components/terminal/TerminalPage';

export const metadata: Metadata = {
  title: 'Research Terminal | KMY Capital',
  description: 'Quantitative alpha signals — momentum, short interest, earnings yield, gross profitability composite.',
};

export default function Terminal() {
  return <TerminalPage />;
}
