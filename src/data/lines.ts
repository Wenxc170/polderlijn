import dutch from './nl-speeds.json' with {type:'json'}
// Corridors are ordered lists, independent of stopping patterns. A leading + marks
// a branch with single-line working between passing stations, * a high-speed link.
export const corridors = [
  // Noord-Holland, Amsterdam and Flevoland
  'HDR HDRZ ANA SGN HWD AMRN AMR HLO CAS UTG KMA WM ZZS KZ ZD ASS ASD ASDM ASA DVD ASB ASHD AC BKL MAS UTZL UT',
  'HWD OBD HN HNK HKS BKG BKF EKZ',
  'ZD ZDK PMW PMR PMO HN',
  'UTG HK BV DRH SPTN SPTZ BLL HLM HAD HIL VH LEDN',
  'ZVT OVN HLM HLMS HWZB ASS',
  'ASS ASDL SHL HFD NVP SSH LEDN DVNK VST GVM LAA GV GVMW RSW DT DTCP SDM RTD',
  'SHL ASDZ RAI DVD DMNZ WP AMPO ALMM ALM ALMP ALMB ALMO LLS DRON KPNZ ZL',
  'ASDM ASSP DMN WP NDB BSMZ HVSM HVS BRN AMF AMFS AVAT NKK PT EML HD NS HDE WZ ZL',
  'RAI ASB',
  'AMPO NDB',
  // Utrechtse Heuvelrug, Groene Hart and the southern Randstad
  'HVS HVSP HOR UTO UT UTVR UTLN HTN HTNC CL GDM ZBM HT VG BTL BET EHS EHST EHV',
  'UTVR BNK DB MRN KLP ED WF OTB AH AHP AHPR VP RH DR BMN ZP DV OST WH ZL',
  'MRN VNDW VNDC RHN',
  'UTO BHV DLD AMF HVL APD APDO TWL DV DVC HON RSN WDN AML AMRI BN HGL ESK ES',
  '+DLD STZ ST SD BRN',
  '+UTO UTM',
  'LEDN LDL APN BDG WD VTN UTT UTLR UT',
  '+APN BSK BSKS WADN WAD WADT GD',
  'GVC VB YPB ZTM ZTMO LLZM GD GDG WD BKL',
  'LAA GVC GV',
  'GD NWK CPS RTA RTN RTD RTB RTZ RTST RLB BRD ZWD DDR DDZD ZLW BDPB BD',
  '*HFD RTD',
  '*RLB BDPB',
  '+DDR DDRS SDTB SDT HBZM GND BHDV GR AKL LDM BSD GDM TPSW TL',
  // Friesland, Groningen and Drenthe
  'ZL MP SWK WV HRY HR AKM GW LW',
  'MP HGV BL ASN HRN GERP GN',
  '+HLGH HLG FN DRP DEI LW LWC HDG FWD',
  'FWD DWE BP GK',
  '+GK ZH',
  'ZH GN',
  '+LW MG SKND SK IJT WK HNP KMW STV',
  '+GN GNN SWD WSM BF WFM UST UHZ UHM RD EEM',
  '+SWD BDM STM LP APG DZW DZ',
  'GERP KW MTH HGZ ZB',
  '+ZB SDA WS NSCH',
  '+ZB VDM',
  // Overijssel, Twente and the Achterhoek
  '+ZL ZLSH KPN',
  '+ZL DL OMN MRB HDB GBG CO DLN NA EMNZ EMN',
  '+MRB VHP DA VZ AML',
  '+ZL HNO RAT NVD WDN',
  'HGL HGLO ODZ',
  '+ES ESE GBR',
  '+APD APDM KBK VEM ZP LC GO DDN HGLG HGL',
  '+ZP VD RL LTV WWW WW',
  'AHP WTV DVN ZV DID',
  '+DID WL DTCH DTC GDR TBG VSV ATN WW',
  '+HVL BNN BNC BNZ LTN EDC ED',
  // Rivierenland and the south
  'AH AHZ EST NML NM NMGO NMD WC RVS O OW RS HTO HT',
  '+TL KTR OP HMN ZA EST',
  'ZLW ZVB ODB RSD ETN BD GZ TBR TBU TB OT BTL',
  'TB HT',
  'RSD BGN RB KBD KRG BZL GS ARN MDB VSS VS',
  'EHV HMBV HMH HM HMBH DN HRT BR VL',
  '+VL TG RV SM RM',
  'RM EC SRN STD LUT BK BDE MT MTBL EDN',
  'EHV GP HZE MZ WT RM',
  '+NM NMH MMLH CK BMR VLB VRY BR',
  'STD GLN SBK SN NH HB HRL LG EGH CVM KRD',
  'MT MTN MES SGL VK SOG KMR VDL HRLW HRL',
  '+LG EGHM',
]

// Control points in degrees for links where a chord would misrepresent the route.
// These are model alignments, not surveying coordinates.
// Track count and electrification are independent. On partially doubled
// stretches the compressed model uses the predominant layout.
const unwired=[
  'HLGH HLG FN DRP DEI LW LWC HDG FWD DWE BP GK ZH GN',
  'LW MG SKND SK IJT WK HNP KMW STV',
  'GN GNN SWD WSM BF WFM UST UHZ UHM RD EEM',
  'SWD BDM STM LP APG DZW DZ',
  'GERP KW MTH HGZ ZB SDA WS NSCH','ZB VDM',
  'MRB VHP DA VZ AML','ES ESE GBR',
  'APD APDM KBK VEM ZP LC GO DDN HGLG HGL',
  'ZP VD RL LTV WWW WW','ZV DID WL DTCH DTC GDR TBG VSV ATN WW',
  'TL KTR OP HMN ZA EST','NMH MMLH CK BMR VLB VRY BR','VL TG RV SM RM',
].map(s=>' '+s+' ')
export const wired=(a:string,b:string)=>!unwired.some(s=>s.includes(' '+a+' '+b+' ')||s.includes(' '+b+' '+a+' '))

export const bends: Record<string, number[][]> = {
  // A small eastward offset at Nieuw-Vennep fits the parallel line
  // beside the model's widened platforms. The real route resumes south
  // of the station. Keep the underlying ProRail observations untouched.
  'HFD RTD': dutch.hsl.map(([x,y],i)=>{
    const clearance=[.71,1,.52,.16][i]||0
    return [x+.0052*clearance,y-.0029*clearance]
  }),
  'RLB BDPB': [[4.543,51.858],[4.569,51.824],[4.604,51.755],[4.63,51.726],[4.65,51.68],[4.69,51.63]],
  'ASS ASDL': [[4.833,52.38]],
  'ASD ASDM': [[4.920,52.375],[4.932,52.369]],
  'ASDL SHL': [[4.823,52.341],[4.786,52.326]],
  'SHL ASDZ': [[4.8,52.323],[4.84,52.338]],
  'HWD OBD': [[4.847,52.685]],
  'PMO HN': [[4.999,52.579],[5.015,52.634]],
  'ASDM ASA': [[4.926,52.354]],
  'RAI DVD': [[4.918,52.333]],
  'RAI ASB': [[4.907,52.334],[4.92,52.328],[4.935,52.319]],
  'AMPO NDB': [[5.133,52.331],[5.105,52.319],[5.101,52.307],[5.136,52.29]],
  'WP AMPO': [[5.069,52.318],[5.11,52.329]],
  'ALMO LLS': [[5.367,52.44],[5.44,52.472]],
  'LLS DRON': [[5.511,52.544],[5.616,52.548]],
  'KPNZ ZL': [[5.965,52.514],[6.043,52.509]],
  'WZ ZL': [[6.035,52.479],[6.064,52.492]],
  'HGV BL': [[6.497,52.748],[6.514,52.8]],
  'MP HGV': [[6.235,52.714],[6.389,52.739]],
  'HVL APD': [[5.513,52.171],[5.59,52.168],[5.732,52.168],[5.859,52.197]],
  'HVL BNN': [[5.518,52.16],[5.568,52.161]],
  'DV OST': [[6.143,52.29]],
  'APDO TWL': [[6.036,52.234]],
  'TWL DV': [[6.134,52.253]],
  'ZP DV': [[6.208,52.192],[6.18,52.229]],
  'WT RM': [[5.803,51.244],[5.927,51.223],[5.98,51.21]],
  'DN HRT': [[5.872,51.439],[5.971,51.431]],
  'VRY BR': [[6.063,51.474],[6.109,51.415]],
  'BGN RB': [[4.293,51.46],[4.231,51.421]],
  'GS ARN': [[3.786,51.492]],
  'DDZD ZLW': [[4.658,51.753]],
  'BRD ZWD': [[4.608,51.824]],
  'GDM ZBM': [[5.259,51.84]],
  // ProRail 540 / 555. Schiedam runs south of the Blijdorp curve.
  // The model adds another 39 units of lateral platform spread at RTD.
  // Keep the Utrecht pair to the east of the HSL and turn into Centraal
  // from the west, via Kleiweg, instead of cutting across the city centre.
  'SDM RTD': [[4.436,51.92355]],
  'RTN RTD': [[4.45919,51.93921],[4.45347,51.93703],[4.45146,51.93383],[4.45045,51.92795],[4.45275,51.92579]],
  'LAA GV': [[4.333,52.0739]],
  'LAA GVC': [[4.337,52.077]],
  'HAD HIL': [[4.569,52.326]],
  'AC BKL': [[4.984,52.243]],
  'OTB AH': [[5.870,51.989],[5.881,51.985]],
  'HVS BRN': [[5.209,52.22]],
  'UT UTO': [[5.116,52.085],[5.124,52.088],[5.127,52.099],[5.118,52.105]],
  'TB HT': [[5.123,51.577],[5.149,51.589],[5.205,51.61],[5.266,51.641],[5.278,51.658]],
  'HB HRL': [[5.948,50.901],[5.966,50.895]],
  'BDE MT': [[5.726,50.88],[5.712,50.868]],
  'UTO UTM': [[5.139,52.101]],
  'HGL HGLO': [[6.81,52.262]],
  'MRN VNDW': [[5.407,52.054],[5.485,52.05]],
  'WADT GD': [[4.682,52.0255]],
  'LLZM GD': [[4.65,52.0193]],
  'GR AKL': [[4.981,51.85]],
  'TL KTR': [[5.477,51.92]],
  'DTC GDR': [[6.317,51.941]],
  'NMD WC': [[5.771,51.815]],
  'NH HB': [[5.916,50.916]],
  'STV KMW': [[5.39,52.89]],
  'RD EEM': [[6.771,53.439],[6.804,53.453]],
  'GNN SWD': [[6.535,53.252]],
  'VEM ZP': [[6.175,52.154]],
}

