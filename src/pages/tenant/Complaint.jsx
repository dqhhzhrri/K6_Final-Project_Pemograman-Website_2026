import { useEffect, useState } from 'react';
import Button from '../../components/common/Button';
import useKostkuData from '../../hooks/useKostkuData';
import { getSession } from '../../services/authService';
import { addComplaint, getComplaints } from '../../services/complaintService';
import { formatComplaintTimestamp } from '../../components/owner/complaintUtils';

export default function Complaint() {
  useKostkuData();
  const user = getSession();
  const [text, setText] = useState('');
  const [mine, setMine] = useState([]);

  useEffect(() => {
    let active = true;

    getComplaints()
      .then((data) => {
        if (!active) return;
        setMine(data.filter((complaint) => complaint.tenantId === String(user.id)));
      })
      .catch(() => {
        if (active) setMine([]);
      });

    return () => {
      active = false;
    };
  }, [user.id]);

  async function send() {
    const created = await addComplaint({ tenantId: user.id, description: text });
    setText('');
    setMine((current) => [created, ...current]);
  }

  return (
    <div className="stack">
      <section className="t-card">
        <h1 className="pay-title">Komplain</h1>
        <label htmlFor="komplain">Apa yang perlu diperbaiki?</label>
        <textarea id="komplain" rows="4" maxLength="500" value={text} onChange={(e) => setText(e.target.value)} />
        <Button disabled={!text.trim()} onClick={send}>Kirim komplain</Button>
      </section>
      {mine.map((complaint) => (
        <section className="t-card" key={complaint.id}>
          <div className="t-card-label">{formatComplaintTimestamp(complaint.createdAt)}, {complaint.status}</div>
          <p>{complaint.description}</p>
          {complaint.response && <p className="reply"><strong>Balasan pemilik:</strong> {complaint.response}</p>}
        </section>
      ))}
    </div>
  );
}
