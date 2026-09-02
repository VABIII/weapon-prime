import { Button } from '@mui/material';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { useReportPost } from '../../hooks/useBoardQueries';

type Props = {
  postId: string;
};

export function ReportButton({ postId }: Props) {
  const { isAuthenticated } = useAuth();
  const report = useReportPost();
  const [done, setDone] = useState(false);

  if (!isAuthenticated || done) return null;

  return (
    <Button
      size="small"
      color="inherit"
      disabled={report.isPending}
      onClick={() =>
        report.mutate(
          { postId, reason: 'Reported from Apollo community board' },
          { onSuccess: () => setDone(true) },
        )
      }
    >
      Report
    </Button>
  );
}
