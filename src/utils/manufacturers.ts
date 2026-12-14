export interface MedicalManufacturer {
  name: string;
  country: string;
  aliases: string[];
}

export const MEDICAL_DEVICE_MANUFACTURERS: MedicalManufacturer[] = [
  { name: 'GE HealthCare', country: 'الولايات المتحدة الأمريكية', aliases: ['GE', 'GE Healthcare', 'GE Medical Systems', 'General Electric Healthcare', 'General Electric', 'جي إي'] },
  { name: 'Dräger', country: 'ألمانيا', aliases: ['Drager', 'Draeger', 'Dräger Medical', 'Drager Medical', 'Draegerwerk', 'دريجر', 'دراغر'] },
  { name: 'Philips', country: 'هولندا', aliases: ['Philips Healthcare', 'Philips Medical Systems', 'فيليبس'] },
  { name: 'Siemens Healthineers', country: 'ألمانيا', aliases: ['Siemens', 'Siemens Healthcare', 'سيمنز'] },
  { name: 'Mindray', country: 'الصين', aliases: ['Shenzhen Mindray', 'ميندراي'] },
  { name: 'B. Braun', country: 'ألمانيا', aliases: ['B Braun', 'B. Braun Medical', 'بي براون'] },
  { name: 'Fresenius Medical Care', country: 'ألمانيا', aliases: ['Fresenius', 'Fresenius Kabi'] },
  { name: 'Canon Medical Systems', country: 'اليابان', aliases: ['Canon Medical', 'Toshiba Medical', 'Toshiba Medical Systems', 'كانون ميديكال'] },
  { name: 'Fujifilm Healthcare', country: 'اليابان', aliases: ['Fujifilm', 'Fuji Film', 'Fujifilm Medical'] },
  { name: 'Olympus', country: 'اليابان', aliases: ['Olympus Medical', 'Olympus Medical Systems'] },
  { name: 'Hitachi Healthcare', country: 'اليابان', aliases: ['Hitachi Medical', 'Hitachi'] },
  { name: 'Nihon Kohden', country: 'اليابان', aliases: ['Nihon Kohden Corporation'] },
  { name: 'Nipro', country: 'اليابان', aliases: ['Nipro Medical'] },
  { name: 'Terumo', country: 'اليابان', aliases: ['Terumo Medical'] },
  { name: 'Shimadzu', country: 'اليابان', aliases: ['Shimadzu Medical Systems'] },
  { name: 'Hologic', country: 'الولايات المتحدة الأمريكية', aliases: ['Hologic Inc'] },
  { name: 'Stryker', country: 'الولايات المتحدة الأمريكية', aliases: ['Stryker Medical'] },
  { name: 'Zimmer Biomet', country: 'الولايات المتحدة الأمريكية', aliases: ['Zimmer', 'Biomet'] },
  { name: 'BD', country: 'الولايات المتحدة الأمريكية', aliases: ['Becton Dickinson', 'Becton, Dickinson and Company', 'Becton Dickenson'] },
  { name: 'Boston Scientific', country: 'الولايات المتحدة الأمريكية', aliases: ['Boston Scientific Corporation'] },
  { name: 'Abbott', country: 'الولايات المتحدة الأمريكية', aliases: ['Abbott Laboratories', 'Abbott Medical'] },
  { name: 'Johnson & Johnson', country: 'الولايات المتحدة الأمريكية', aliases: ['Johnson and Johnson', 'J&J', 'Ethicon'] },
  { name: 'Getinge', country: 'السويد', aliases: ['Getinge Group', 'Maquet'] },
  { name: 'Löwenstein Medical', country: 'ألمانيا', aliases: ['Lowenstein Medical', 'Weinmann'] },
  { name: 'Hamilton Medical', country: 'سويسرا', aliases: ['Hamilton Medical AG'] },
  { name: 'ZOLL Medical', country: 'الولايات المتحدة الأمريكية', aliases: ['Zoll', 'ZOLL'] },
  { name: 'Welch Allyn', country: 'الولايات المتحدة الأمريكية', aliases: ['Welch Allyn Medical'] },
  { name: 'Masimo', country: 'الولايات المتحدة الأمريكية', aliases: ['Masimo Corporation'] },
  { name: 'ResMed', country: 'الولايات المتحدة الأمريكية', aliases: ['ResMed Inc'] },
  { name: 'Natus Medical', country: 'الولايات المتحدة الأمريكية', aliases: ['Natus'] },
  { name: 'Edan Instruments', country: 'الصين', aliases: ['Edan', 'EDAN'] },
  { name: 'Comen', country: 'الصين', aliases: ['Shenzhen Comen Medical'] },
  { name: 'Yuwell', country: 'الصين', aliases: ['Jiangsu Yuyue'] },
  { name: 'Contec Medical Systems', country: 'الصين', aliases: ['Contec', 'CONTEC'] },
  { name: 'SonoScape', country: 'الصين', aliases: ['SonoScape Medical'] },
  { name: 'Chison', country: 'الصين', aliases: ['Chison Medical'] },
  { name: 'United Imaging', country: 'الصين', aliases: ['United Imaging Healthcare', 'UIH'] },
  { name: 'Neusoft Medical', country: 'الصين', aliases: ['Neusoft'] },
  { name: 'Lepu Medical', country: 'الصين', aliases: ['Lepu'] },
  { name: 'Esaote', country: 'إيطاليا', aliases: ['Esaote Medical'] },
  { name: 'Samsung Medison', country: 'كوريا الجنوبية', aliases: ['Samsung Healthcare', 'Samsung Medical'] },
  { name: 'Vyaire Medical', country: 'الولايات المتحدة الأمريكية', aliases: ['Vyaire'] },
  { name: 'Air Liquide Medical Systems', country: 'فرنسا', aliases: ['Air Liquide Medical'] },
  { name: 'Fisher & Paykel Healthcare', country: 'نيوزيلندا', aliases: ['Fisher and Paykel', 'F&P Healthcare'] },
  { name: 'Medela', country: 'سويسرا', aliases: ['Medela Healthcare'] },
  { name: 'Schiller', country: 'سويسرا', aliases: ['Schiller AG', 'Schiller Medical'] },
  { name: 'Spacelabs Healthcare', country: 'الولايات المتحدة الأمريكية', aliases: ['Spacelabs'] },
  { name: 'Baxter', country: 'الولايات المتحدة الأمريكية', aliases: ['Baxter Healthcare'] },
  { name: 'ICU Medical', country: 'الولايات المتحدة الأمريكية', aliases: ['ICU Medical Inc'] },
  { name: 'Smiths Medical', country: 'المملكة المتحدة', aliases: ['Smiths Group Medical'] },
  { name: 'Penlon', country: 'المملكة المتحدة', aliases: ['Penlon Limited'] },
  { name: 'Intersurgical', country: 'المملكة المتحدة', aliases: ['Intersurgical Ltd'] },
  { name: 'Vygon', country: 'فرنسا', aliases: ['Vygon SA'] },
  { name: 'Ambu', country: 'الدنمارك', aliases: ['Ambu A/S'] },
  { name: 'Teleflex', country: 'الولايات المتحدة الأمريكية', aliases: ['Teleflex Medical'] },
  { name: 'Arjo', country: 'السويد', aliases: ['Arjo AB'] },
  { name: 'Miele', country: 'ألمانيا', aliases: ['Miele Professional'] },
  { name: 'Belimed', country: 'سويسرا', aliases: ['Belimed AG'] },
  { name: 'Tuttnauer', country: 'إسرائيل', aliases: ['Tuttnauer Europe'] },
  { name: 'MELAG', country: 'ألمانيا', aliases: ['Melag Medizintechnik'] },
  { name: 'Steelco', country: 'إيطاليا', aliases: ['Steelco SpA'] },
  { name: 'STERIS', country: 'الولايات المتحدة الأمريكية', aliases: ['Steris Corporation'] },
  { name: 'Midmark', country: 'الولايات المتحدة الأمريكية', aliases: ['Midmark Corporation'] },
  { name: 'Dentsply Sirona', country: 'الولايات المتحدة الأمريكية', aliases: ['Dentsply', 'Sirona'] },
  { name: 'KaVo', country: 'ألمانيا', aliases: ['KaVo Dental'] },
  { name: 'Planmeca', country: 'فنلندا', aliases: ['Planmeca Oy'] },
  { name: 'Carestream', country: 'الولايات المتحدة الأمريكية', aliases: ['Carestream Health'] },
  { name: 'Agfa', country: 'بلجيكا', aliases: ['Agfa HealthCare'] },
  { name: 'Konica Minolta', country: 'اليابان', aliases: ['Konica Minolta Healthcare'] },
  { name: 'Varian', country: 'الولايات المتحدة الأمريكية', aliases: ['Varian Medical Systems'] },
  { name: 'Elekta', country: 'السويد', aliases: ['Elekta AB'] },
  { name: 'Accuray', country: 'الولايات المتحدة الأمريكية', aliases: ['Accuray Inc'] },
  { name: 'IBA', country: 'بلجيكا', aliases: ['Ion Beam Applications'] },
  { name: 'NIDEK', country: 'اليابان', aliases: ['Nidek Medical'] },
  { name: 'Topcon', country: 'اليابان', aliases: ['Topcon Healthcare'] },
  { name: 'Roche Diagnostics', country: 'سويسرا', aliases: ['Roche', 'Roche Diagnostics International'] },
  { name: 'Thermo Fisher Scientific', country: 'الولايات المتحدة الأمريكية', aliases: ['Thermo Fisher', 'Thermo Scientific'] },
  { name: 'Bio-Rad', country: 'الولايات المتحدة الأمريكية', aliases: ['Bio Rad', 'Bio-Rad Laboratories'] },
  { name: 'Beckman Coulter', country: 'الولايات المتحدة الأمريكية', aliases: ['Beckman'] },
  { name: 'Sysmex', country: 'اليابان', aliases: ['Sysmex Corporation'] },
  { name: 'HORIBA', country: 'اليابان', aliases: ['Horiba Medical'] },
  { name: 'Werfen', country: 'إسبانيا', aliases: ['Werfen Group'] },
  { name: 'DiaSorin', country: 'إيطاليا', aliases: ['Diasorin'] },
  { name: 'Randox', country: 'المملكة المتحدة', aliases: ['Randox Laboratories'] },
  { name: 'Radiometer', country: 'الدنمارك', aliases: ['Radiometer Medical'] },
  { name: 'Medtronic', country: 'إيرلندا', aliases: ['Medtronic plc'] },
  { name: 'KARL STORZ', country: 'ألمانيا', aliases: ['Karl Storz Endoscopy'] },
  { name: 'Richard Wolf', country: 'ألمانيا', aliases: ['Richard Wolf GmbH'] },
  { name: 'Leica Microsystems', country: 'ألمانيا', aliases: ['Leica Medical'] },
  { name: 'ZEISS', country: 'ألمانيا', aliases: ['Carl Zeiss Meditec', 'Zeiss Medical'] },
  { name: 'Pentax Medical', country: 'اليابان', aliases: ['PENTAX'] },
  { name: 'Erbe Elektromedizin', country: 'ألمانيا', aliases: ['Erbe Medical'] },
  { name: 'ATMOS MedizinTechnik', country: 'ألمانيا', aliases: ['ATMOS Medical', 'Atmos'] },
  { name: 'HEINE Optotechnik', country: 'ألمانيا', aliases: ['Heine'] },
  { name: 'KLS Martin', country: 'ألمانيا', aliases: ['KLS Martin Group'] },
  { name: 'Linet', country: 'التشيك', aliases: ['Linet Group'] },
  { name: 'BPL Medical Technologies', country: 'الهند', aliases: ['BPL Medical', 'BPL'] },
  { name: 'Trivitron Healthcare', country: 'الهند', aliases: ['Trivitron'] },
  { name: 'Skanray Technologies', country: 'الهند', aliases: ['Skanray'] },
  { name: 'Omron Healthcare', country: 'اليابان', aliases: ['Omron'] },
  { name: 'A&D Medical', country: 'اليابان', aliases: ['A&D Company'] },
  { name: 'Microlife', country: 'سويسرا', aliases: ['Microlife Corporation'] },
  { name: 'Rossmax', country: 'تايوان', aliases: ['Rossmax International'] },
  { name: 'Bistos', country: 'كوريا الجنوبية', aliases: ['Bistos Co'] },
  { name: 'Aohua', country: 'الصين', aliases: ['Aohua Endoscopy'] },
  { name: 'Wondfo', country: 'الصين', aliases: ['Guangzhou Wondfo'] },
];

const normalizeManufacturerKey = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff]/g, '');

const manufacturerByName = new Map<string, MedicalManufacturer>();
for (const manufacturer of MEDICAL_DEVICE_MANUFACTURERS) {
  for (const alias of [manufacturer.name, ...manufacturer.aliases]) {
    manufacturerByName.set(normalizeManufacturerKey(alias), manufacturer);
  }
}

export function getManufacturerCountry(brand: string): string | undefined {
  return manufacturerByName.get(normalizeManufacturerKey(brand.trim()))?.country;
}
