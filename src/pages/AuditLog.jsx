import { useState, useEffect, useCallback } from 'react';
import { useWallet } from '../context/WalletContext';
import { CONTRACT_ADDRESS } from '../config/contract';
import { ethers } from 'ethers';
import AuditTimeline from '../components/AuditTimeline';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

export default function AuditLog() {
  const { account, readContract, provider } = useWallet();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const loadEvents = useCallback(async () => {
    if (!readContract || !provider) {
      setLoading(false);
      return;
    }

    try {
      // Query recent blockchain events (last ~5000 blocks)
      const currentBlock = await provider.getBlockNumber();
      const fromBlock = Math.max(0, currentBlock - 5000);

      const eventPromises = [
        readContract.queryFilter('RecordAdded', fromBlock, currentBlock),
        readContract.queryFilter('AccessGranted', fromBlock, currentBlock),
        readContract.queryFilter('AccessRevoked', fromBlock, currentBlock),
        readContract.queryFilter('DoctorVerified', fromBlock, currentBlock),
      ];

      const [recordEvents, grantEvents, revokeEvents, verifyEvents] = await Promise.all(eventPromises);

      const allEvents = [
        ...recordEvents.map(e => ({
          eventName: 'RecordAdded',
          patient: e.args[0],
          documentHash: e.args[1],
          doctor: e.args[2],
          timestamp: e.args[3] ? Number(e.args[3]) : null,
          transactionHash: e.transactionHash,
          blockNumber: e.blockNumber,
        })),
        ...grantEvents.map(e => ({
          eventName: 'AccessGranted',
          patient: e.args[0],
          doctor: e.args[1],
          transactionHash: e.transactionHash,
          blockNumber: e.blockNumber,
        })),
        ...revokeEvents.map(e => ({
          eventName: 'AccessRevoked',
          patient: e.args[0],
          doctor: e.args[1],
          transactionHash: e.transactionHash,
          blockNumber: e.blockNumber,
        })),
        ...verifyEvents.map(e => ({
          eventName: 'DoctorVerified',
          doctor: e.args[0],
          transactionHash: e.transactionHash,
          blockNumber: e.blockNumber,
        })),
      ];

      // Sort by block number descending (most recent first)
      allEvents.sort((a, b) => (b.blockNumber || 0) - (a.blockNumber || 0));

      setEvents(allEvents);
    } catch (err) {
      console.error('Failed to load events:', err);
      toast.error('Failed to load blockchain events');
    } finally {
      setLoading(false);
    }
  }, [readContract, provider]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const filteredEvents = filter === 'all'
    ? events
    : events.filter(e => {
        if (filter === 'records') return e.eventName === 'RecordAdded';
        if (filter === 'access') return ['AccessGranted', 'AccessRevoked'].includes(e.eventName);
        if (filter === 'mine') {
          return (
            e.patient?.toLowerCase() === account?.toLowerCase() ||
            e.doctor?.toLowerCase() === account?.toLowerCase()
          );
        }
        return true;
      });

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <LoadingSpinner text="Scanning blockchain events..." />
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="page-header animate-fadeInUp">
          <h1>📜 Blockchain Audit Log</h1>
          <p>Immutable event history pulled directly from the Polygon blockchain. Every action is permanently recorded.</p>
        </div>

        {/* Filters */}
        <div className="animate-fadeInUp stagger-1" style={{ marginBottom: 'var(--space-xl)', display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
          {[
            { key: 'all', label: 'All Events' },
            { key: 'records', label: 'Records Only' },
            { key: 'access', label: 'Access Changes' },
            { key: 'mine', label: 'My Activity' },
          ].map(f => (
            <button
              key={f.key}
              className={`btn ${filter === f.key ? 'btn-primary' : 'btn-secondary'} btn-sm`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
          <span style={{ color: 'var(--color-text-muted)', fontSize: '0.82rem', alignSelf: 'center', marginLeft: 'auto' }}>
            {filteredEvents.length} event{filteredEvents.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Timeline */}
        <div className="animate-fadeInUp stagger-2" style={{ maxWidth: '700px' }}>
          <AuditTimeline events={filteredEvents} />
        </div>
      </div>
    </div>
  );
}
