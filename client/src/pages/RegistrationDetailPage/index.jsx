import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ReceptionistRegistrationShell,
  AppIcon,
  SectionCard,
  StatusBadge,
} from '../ReceptionistRegistrationShared/ReceptionistRegistrationShell';
import { deleteRegistration, fetchRegistrationDetail } from '../../api/registrations';

function RegistrationDetailPage() {
  const navigate = useNavigate();
  const { registrationId } = useParams();
  const [record, setRecord] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function load() {
      const result = await fetchRegistrationDetail(registrationId);
      if (!ignore) {
        setRecord(result);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [registrationId]);

  async function handleDelete() {
    if (!record || deleting) {
      return;
    }

    const accepted = window.confirm(`Bạn có chắc muốn hủy phiếu ${record.code}? Dữ liệu liên quan sẽ bị xóa khỏi hệ thống.`);
    if (!accepted) {
      return;
    }

    setDeleting(true);
    try {
      await deleteRegistration(record.code);
      navigate('/register');
    } catch (error) {
      const message = error?.response?.data?.message || 'Không thể hủy phiếu. Vui lòng thử lại.';
      window.alert(message);
    } finally {
      setDeleting(false);
    }
  }

  if (!record) {
    return (
      <ReceptionistRegistrationShell
        activeTab="Chi tiết"
        title="Chi tiết phiếu đăng ký"
        breadcrumbs={[
          { label: 'Trang chủ', to: '/home' },
          { label: 'Danh sách phiếu đăng ký', to: '/register' },
          { label: registrationId || 'Chi tiết' },
        ]}
      >
        <section className="registration-table-card">
          <div className="registration-table-foot">
            <span>Đang tải chi tiết phiếu...</span>
          </div>
        </section>
      </ReceptionistRegistrationShell>
    );
  }

  const hasSchedule = Boolean(record.scheduleId);

  return (
    <ReceptionistRegistrationShell
      activeTab="Chi tiết"
      title={`Chi tiết phiếu ${record.code}`}
      subtitle={`Tạo ngày ${record.createdAt} - Người tạo: ${record.createdBy}`}
      titleBadge={{ label: record.status, className: 'warning' }}
      breadcrumbs={[
        { label: 'Trang chủ', to: '/home' },
        { label: 'Danh sách phiếu đăng ký', to: '/register' },
        { label: `Chi tiết ${record.code}` },
      ]}
      headerActions={
        <>
          <button className="registration-button" type="button">
            <AppIcon name="printer" />
            <span>In phiếu</span>
          </button>
          <button className="registration-button" type="button">
            <AppIcon name="bank" />
            <span>Chuyển kế toán</span>
          </button>
          <button className="registration-button primary" type="button" onClick={() => navigate(`/register/${record.code}/edit`)}>
            <AppIcon name="edit" />
            <span>Chỉnh sửa</span>
          </button>
          <button className="registration-button danger" type="button" onClick={handleDelete} disabled={deleting}>
            <AppIcon name="x" />
            <span>{deleting ? 'Đang hủy...' : 'Hủy phiếu'}</span>
          </button>
        </>
      }
    >
      <div className="registration-detail-banner">
        {hasSchedule ? (
          <>
            <strong>Phiếu đã có lịch thi</strong>
            <span>
              Lịch thi đã được chọn vào ngày {record.schedule?.date || '---'}, lúc {record.schedule?.time || '---'}, phòng {record.schedule?.room || '---'}.
            </span>
          </>
        ) : (
          <>
            <strong>Cần xử lý - Chưa thanh toán và chưa chọn lịch thi</strong>
            <span>Phiếu chưa được thanh toán. Vui lòng chỉnh sửa để chọn lịch thi và chuyển cho kế toán xuất hóa đơn.</span>
          </>
        )}
      </div>

      <div className="registration-grid two-column">
        <div className="registration-grid single-column">
          <SectionCard title="Thông tin phiếu đăng ký" icon="clipboard">
            <div className="registration-kv">
              <Kv label="Mã phiếu" value={record.code} monospace />
              <Kv label="Ngày tạo" value={record.createdAt} />
              <Kv label="Trạng thái" value={<StatusBadge status={record.status} />} />
              <Kv label="Người tạo" value={record.createdBy} />
              <Kv label="Mã danh sách PH" value={record.waitingList} />
              <Kv label="Phương thức TT" value={record.paymentMethod} />
              <Kv label="Mã hóa đơn" value={record.invoiceCode} />
              <Kv label="Chiết khấu" value={record.discount} />
            </div>
          </SectionCard>

          <SectionCard title="Danh sách thí sinh" icon="users" subtitle={`${record.candidates.length} thí sinh`}>
            <table className="registration-compact-table">
              <thead>
                <tr>
                  <th>Mã thí sinh</th>
                  <th>Họ và tên</th>
                  <th>Ngày sinh</th>
                  <th>Giới tính</th>
                  <th>SĐT</th>
                  <th>Email</th>
                  <th>Địa chỉ</th>
                </tr>
              </thead>
              <tbody>
                {record.candidates.map((candidate) => (
                  <tr key={candidate.candidateCode}>
                    <td className="registration-code-link">{candidate.candidateCode}</td>
                    <td>
                      <strong>{candidate.name}</strong>
                    </td>
                    <td>{candidate.birthday}</td>
                    <td>{candidate.gender}</td>
                    <td>{candidate.phone}</td>
                    <td>{candidate.email || '—'}</td>
                    <td>{candidate.address || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </SectionCard>

          <SectionCard title="Chứng chỉ và lịch thi" icon="calendar">
            {hasSchedule ? (
              <div className="registration-kv" style={{ marginBottom: 16 }}>
                <Kv label="Mã lịch thi" value={record.schedule?.id || record.scheduleId} monospace />
                <Kv label="Ngày thi" value={record.schedule?.date || '---'} />
                <Kv label="Giờ thi" value={record.schedule?.time || '---'} />
                <Kv label="Phòng thi" value={record.schedule?.room || '---'} />
              </div>
            ) : (
              <div className="registration-note-banner">Chưa chọn lịch thi. Vui lòng chỉnh sửa phiếu để chọn lịch thi phù hợp.</div>
            )}

            <div className="registration-kv">
              <Kv label="Loại chứng chỉ" value={record.certificateName} />
              <Kv label="Hiệu lực" value={record.duration} />
              <Kv label="Đơn giá" value={record.unitPriceLabel} monospace />
              <Kv label="Mã phiếu thi" value={record.examTicketCode} />
            </div>
          </SectionCard>
        </div>

        <div className="registration-grid single-column">
          <SectionCard title="Thông tin khách hàng" icon="user">
            <div className="registration-type-option active" style={{ marginBottom: 14 }}>
              <div className="registration-type-option-copy">
                <strong>{record.customerTypeLabel}</strong>
              </div>
            </div>
            <div className="registration-kv" style={{ gridTemplateColumns: '1fr' }}>
              <Kv label="Mã khách hàng" value={record.customerCode} monospace />
              <Kv label="Họ và tên" value={record.customerName} />
              <Kv label="Số điện thoại" value={record.phone} />
              <Kv label="Email" value={record.email || '—'} />
              <Kv label="Địa chỉ" value={record.address || '—'} />
            </div>
          </SectionCard>

          <SectionCard title="Thông tin thanh toán" icon="money">
            <div className="registration-payment-list">
              <div className="registration-payment-status">
                <strong>{record.status}</strong>
                <span>Chưa liên kết hóa đơn</span>
              </div>
              <PaymentRow label="Phương thức" value={record.paymentMethod} />
              <PaymentRow label="Chiết khấu" value={record.discount} />
              <PaymentRow label="Mã hóa đơn" value={record.invoiceCode === '—' ? 'Chưa có' : record.invoiceCode} />
              <PaymentRow label="Tổng tiền" value={record.totalLabel} />
              <PaymentRow label="Sau chiết khấu" value={record.afterDiscountLabel} strong />
            </div>
          </SectionCard>
        </div>
      </div>
    </ReceptionistRegistrationShell>
  );
}

function Kv({ label, monospace = false, value }) {
  return (
    <div className="registration-kv-block">
      <label>{label}</label>
      {typeof value === 'string' ? <p className={monospace ? 'registration-code-link' : ''}>{value}</p> : value}
    </div>
  );
}

function PaymentRow({ label, value, strong = false }) {
  return (
    <div className="registration-payment-row">
      <span>{label}</span>
      <strong style={strong ? { color: '#446cbc' } : undefined}>{value}</strong>
    </div>
  );
}

export default RegistrationDetailPage;
