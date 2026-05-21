import { truncateAddress, formatDate } from '../utils/format';
import { HiOutlineTrash } from 'react-icons/hi';
import { getAddressUrl } from '../config/networks';

/**
 * Table showing authorized doctors with revoke actions
 */
export default function AccessTable({ doctors, onRevoke, isRevoking, revokingAddr }) {
  if (!doctors || doctors.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🔒</div>
        <h3>No Authorized Doctors</h3>
        <p>Grant access to a doctor using their wallet address above.</p>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Doctor Address</th>
            <th>Polygonscan</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {doctors.map((addr, i) => (
            <tr key={addr} className="animate-fadeInUp" style={{ animationDelay: `${i * 0.05}s` }}>
              <td>{i + 1}</td>
              <td>
                <span className="address">{truncateAddress(addr, 6)}</span>
              </td>
              <td>
                <a
                  href={getAddressUrl(addr)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  View ↗
                </a>
              </td>
              <td>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => onRevoke(addr)}
                  disabled={isRevoking && revokingAddr === addr}
                >
                  {isRevoking && revokingAddr === addr ? (
                    <>
                      <span className="spinner-sm" /> Revoking...
                    </>
                  ) : (
                    <>
                      <HiOutlineTrash /> Revoke
                    </>
                  )}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
