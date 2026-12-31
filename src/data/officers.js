/* Fictional staff. The PINs are for the demo only and are shown on screen. */
export const CREDIT_OFFICERS = ['Priya Raman', 'Karthik Subramanian', 'Neha Kulkarni']
export const INSPECTORS = ['Murugan Velu', 'Imran Sheikh', 'Ravi Teja']
/** Senior officers, in approval order. */
export const APPROVERS = ['Meenakshi Sundaram', 'Vikram Desai', 'Thomas Varghese']

const STAFF = {
  'Priya Raman': ['Credit Officer', 'SF1042', '2468', '4410'], 'Karthik Subramanian': ['Credit Officer', 'SF1057', '1357', '7726'], 'Neha Kulkarni': ['Credit Officer', 'SF1063', '8024', '3091'],
  'Murugan Velu': ['Investigating Officer', 'SF2011', '1122', '5583'], 'Imran Sheikh': ['Investigating Officer', 'SF2018', '3344', '6172'], 'Ravi Teja': ['Investigating Officer', 'SF2024', '5566', '8840'],
  'Meenakshi Sundaram': ['Branch Credit Manager', 'SF0315', '7391', '2205'], 'Vikram Desai': ['Regional Credit Head', 'SF0128', '4826', '9917'], 'Thomas Varghese': ['Chief Credit Officer', 'SF0009', '9150', '1348'],
}
export const officerOf = (name) => { const [role, emp, pin, mobile] = STAFF[name] || ['Officer', '–', '0000', '0000']; return { name, role, emp, pin, mobile } }
