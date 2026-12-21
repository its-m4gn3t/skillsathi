import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import PageHeader from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Badge } from '@/components/ui/Badge';
import api from '@/utils/api';

const KYC = () => {
  const [status, setStatus] = useState('pending');
  const [document, setDocument] = useState('');
  const [loading, setLoading] = useState(false);

  const loadStatus = async () => {
    try {
      const res = await api.get('/kyc/status');
      setStatus(res.data?.kyc_status || 'pending');
      setDocument(res.data?.kyc_document || '');
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const submit = async () => {
    if (!document.trim()) {
      toast.error('Please provide document proof.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/kyc/submit', { document });
      toast.success('KYC document submitted for review.');
      await loadStatus();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not submit KYC.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="KYC Verification"
        title="Verify your identity"
        subtitle="Submit a Nepal-based document (citizenship or passport) for verification."
      />

      <Card className="space-y-4 p-4">
        <div className="flex items-center gap-2">
          <Badge variant={status === 'verified' ? 'success' : status === 'rejected' ? 'destructive' : 'secondary'}>
            {status}
          </Badge>
          {status === 'verified' ? (
            <span className="text-sm text-muted-foreground">You are verified. 499 bonus points credited.</span>
          ) : null}
        </div>

        {status !== 'verified' ? (
          <>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Document proof (text or reference)</label>
              <label className="text-sm font-medium" htmlFor="kyc-doc">Document proof</label>
            <Textarea
                id="kyc-doc"
                rows={4}
                value={document}
                onChange={(e) => setDocument(e.target.value)}
                placeholder="Paste your citizenship/passport number or document reference..."
              />
            </div>
            <Button onClick={submit} disabled={loading}>
              {loading ? 'Submitting...' : 'Submit for verification'}
            </Button>
          </>
        ) : null}
      </Card>
    </div>
  );
};

export default KYC;
