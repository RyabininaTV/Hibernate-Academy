import { Link } from 'wouter';
import { EmptyState } from '@/lib/common';

export default function NotFound() {
  return (
    <div className="py-16">
      <EmptyState
        mark="EntityNotFoundException: 404"
        title="Такой страницы нет"
        text="Адрес не сопоставлен ни с одним разделом академии."
        action={<Link href="/" className="text-sm text-primary underline-offset-4 hover:underline" data-testid="link-home">Вернуться к обзору</Link>}
      />
    </div>
  );
}
