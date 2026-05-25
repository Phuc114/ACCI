import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ReceptionistRegistrationShell, AppIcon, StatusBadge } from '../ReceptionistRegistrationShared/ReceptionistRegistrationShell';
import { fetchRegistrations } from '../../api/registrations';

function RegistrationListPage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('Tat ca trang thai');
  const [customerFilter, setCustomerFilter] = useState('Tat ca loai KH');
  const [periodFilter, setPeriodFilter] = useState('7 ngay qua');
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;

    async function load() {
      setLoading(true);
      try {
        const result = await fetchRegistrations({
          keyword,
          status: statusFilter,
          customerType: customerFilter,
          period: periodFilter,
        });

        if (!ignore) {
          setItems(result.items || []);
          setSummary(result.summary || null);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [customerFilter, keyword, periodFilter, statusFilter]);

  const summaryCards = useMemo(() => {
    if (!summary) {
      return [];
    }

    return [
      { label: 'Tổng phiếu', value: summary.total, tone: 'blue' },
      { label: 'Chờ thanh toán', value: summary.choThanhToan, tone: 'amber' },
      { label: 'Đã thanh toán', value: summary.daThanhToan, tone: 'green' },
      { label: 'Chờ phát hành', value: summary.choPhatHanh, tone: 'blue' },
      { label: 'Đã hủy', value: summary.daHuy, tone: 'red' },
    ];
  }, [summary]);

  return (
    <ReceptionistRegistrationShell
      activeTab="Danh sách"
      title="Danh sách phiếu đăng ký"
      subtitle="Quản lý tất cả phiếu đăng ký thi chứng chỉ của khách hàng"
      breadcrumbs={[
        { label: 'Trang chủ', to: '/home' },
        { label: 'Danh sách phiếu đăng ký' },
      ]}
      headerActions={
        <>
          <button className="registration-button" type="button">
            <AppIcon name="download" />
            <span>Xuất file</span>
          </button>
          <button className="registration-button primary" type="button" onClick={() => navigate('/register/new')}>
            <AppIcon name="plusCircle" />
            <span>Tạo phiếu đăng ký</span>
          </button>
        </>
      }
    >
      <section className="registration-summary-cards">
        {summaryCards.map((item) => (
          <article key={item.label} className={`registration-summary-card tone-${item.tone}`}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            <div className="registration-summary-bar">
              <i />
            </div>
          </article>
        ))}
      </section>

      <section className="registration-toolbar">
        <div className="registration-search">
          <AppIcon name="search" />
          <input
            type="text"
            value={keyword}
            placeholder="Tìm theo mã phiếu, tên, SĐT, email..."
            onChange={(event) => setKeyword(event.target.value)}
          />
        </div>

        <select className="registration-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="Tat ca trang thai">Tất cả trạng thái</option>
          <option value="Cho thanh toan">Chờ thanh toán</option>
          <option value="Da thanh toan">Đã thanh toán</option>
          <option value="Cho phat hanh">Chờ phát hành</option>
          <option value="Da huy">Đã hủy</option>
          <option value="Dang xu ly">Đang xử lý</option>
        </select>

        <select className="registration-select" value={customerFilter} onChange={(event) => setCustomerFilter(event.target.value)}>
          <option value="Tat ca loai KH">Tất cả loại KH</option>
          <option value="Khach tu do">Khách tự do</option>
          <option value="Khach don vi">Khách đơn vị</option>
        </select>

        <select className="registration-select" value={periodFilter} onChange={(event) => setPeriodFilter(event.target.value)}>
          <option value="7 ngay qua">7 ngày qua</option>
          <option value="30 ngay qua">30 ngày qua</option>
          <option value="Nam nay">Năm nay</option>
        </select>
      </section>

      <section className="registration-table-card">
        <div className="registration-table-wrap">
          <table className="registration-table">
            <thead>
              <tr>
                <th>Mã phiếu</th>
                <th>Ngày</th>
                <th>Khách hàng</th>
                <th>Đơn vị</th>
                <th>SĐT</th>
                <th>Email</th>
                <th>TT</th>
                <th>CK%</th>
                <th>Mã HĐ</th>
                <th>Trạng thái</th>
                <th>Người tạo</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.code}>
                  <td className="registration-code-link">{item.code}</td>
                  <td>{item.date}</td>
                  <td>
                    <strong>{item.customerName}</strong>
                    <div className="registration-muted">{item.customerType}</div>
                  </td>
                  <td>{item.company}</td>
                  <td>{item.phone}</td>
                  <td>{item.email}</td>
                  <td>{item.paymentMethod}</td>
                  <td>{item.discountLabel || `${item.discount}%`}</td>
                  <td>{item.invoiceCode}</td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                  <td>{item.createdBy}</td>
                  <td>
                    <div className="registration-action-icons">
                      <button className="registration-icon-button" type="button" onClick={() => navigate(`/register/${item.code}`)}>
                        <AppIcon name="eye" />
                      </button>
                      <button className="registration-icon-button" type="button" onClick={() => navigate(`/register/${item.code}/edit`)}>
                        <AppIcon name="edit" />
                      </button>
                      <button className="registration-icon-button" type="button">
                        <AppIcon name="printer" />
                      </button>
                      <button className="registration-icon-button" type="button">
                        <AppIcon name="more" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="registration-table-foot">
          <span>{loading ? 'Đang tải dữ liệu...' : `Hiển thị ${items.length} phiếu đăng ký`}</span>
          <span>Trang 1 / 1</span>
        </div>
      </section>
    </ReceptionistRegistrationShell>
  );
}

export default RegistrationListPage;
