import { slotLabel } from '../constants/slots';
import { formatDate } from '../utils/date';

// Lists readings with Edit / Delete buttons. Readings arrive from the API
// sorted by date (newest first) and then by slot.
function ReadingsTable({ readings, editingId, onEdit, onDelete }) {
  return (
    <div className="table-wrapper">
      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Time slot</th>
            <th className="numeric">Value (mg/dl)</th>
            <th className="actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {readings.map((reading) => (
            <tr key={reading.id} className={reading.id === editingId ? 'row-editing' : undefined}>
              <td>{formatDate(reading.date)}</td>
              <td>{slotLabel(reading.slot)}</td>
              <td className="numeric">{reading.value}</td>
              <td className="actions">
                <button type="button" className="btn btn-secondary btn-small" onClick={() => onEdit(reading)}>
                  Edit
                </button>
                <button type="button" className="btn btn-danger btn-small" onClick={() => onDelete(reading)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ReadingsTable;
