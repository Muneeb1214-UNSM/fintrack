// Complete transaction history (all months), with search, filters, sorting,
// edit, delete and CSV export of whatever is currently in the list.
import { useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { useData } from '../context/DataContext';
import { Button, PageHeader } from '../components/ui';
import { TransactionList } from '../components/TransactionList';
import { TransactionForm } from '../components/TransactionForm';
import { downloadFile, transactionsCsv } from '../lib/exporters';
import { todayString } from '../lib/format';

export default function TransactionsPage() {
  const { data } = useData();
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageHeader
        title="Transaction history"
        subtitle="Every income and expense you have recorded, across all months."
        actions={
          <>
            <Button
              variant="secondary"
              icon={Download}
              disabled={!data.transactions.length}
              onClick={() => downloadFile(`transactions-${todayString()}.csv`, transactionsCsv(data.transactions, data.categories), 'text/csv;charset=utf-8')}
            >
              Export CSV
            </Button>
            <Button icon={Plus} onClick={() => setAdding(true)}>
              Add transaction
            </Button>
          </>
        }
      />
      <TransactionList transactions={data.transactions} emptyAction={<Button icon={Plus} onClick={() => setAdding(true)}>Add transaction</Button>} />
      <TransactionForm open={adding} onClose={() => setAdding(false)} />
    </>
  );
}
