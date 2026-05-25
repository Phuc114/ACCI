const AUTH_SOURCES = [
  { table: 'NVKeToan', role: 'Ke toan', idColumn: 'MaNVKeToan' },
  { table: 'NVTiepNhan', role: 'Tiep nhan', idColumn: 'MaNVTiepNhan' },
  { table: 'NVNhapLieu', role: 'Nhap lieu', idColumn: 'MaNVNhapLieu' },
  { table: 'NVToChucThi', role: 'To chuc thi', idColumn: 'MaNVToChucThi' },
  { table: 'NVCoiThi', role: 'Coi thi', idColumn: 'MaNVCoiThi' },
];

module.exports = {
  AUTH_SOURCES,
};
