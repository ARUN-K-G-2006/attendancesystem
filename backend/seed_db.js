/**
 * ONE-TIME DATABASE SEEDER (backend/seed_db.js)
 * Populates the students table with the entire 2024 ECE Batch.
 * Sets Class to 'B.E' and formats the photo paths to match the '001.png' file naming.
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

const studentManifest = {
    "24EC001": "ABHINAV K", "24EC002": "ABHIRAKSHA M", "24EC003": "AJAY KUMAR R", "24EC004": "AKARSON S",
    "24EC005": "AKASH V", "24EC006": "AKSHAYA K", "24EC007": "AKSHAYA M", "24EC008": "AMALA ALLSON N",
    "24EC009": "AMUTHA BHARATHI A", "24EC010": "ANANDH RAM M", "24EC011": "ANUJA T", "24EC012": "ARAVINDHAN S",
    "24EC013": "ARJUNAN J", "24EC014": "ARUN K G", "24EC015": "ARUN KUMAR P", "24EC016": "ARURAN J",
    "24EC017": "ASHWANTH S", "24EC018": "ASHWIN R", "24EC019": "ASVITHA M S", "24EC020": "BALAMURUGAN S",
    "24EC021": "BALASRISABHARI B", "24EC022": "BARATH M", "24EC023": "BAVITHRAN N", "24EC024": "BHARATHRAAM M",
    "24EC025": "BHUVANSREE B", "24EC026": "BRIDLEEN P", "24EC027": "CHANDRU J", "24EC028": "CHRISTY RUTH LALITHA",
    "24EC029": "DANILA SELENE S", "24EC030": "DARSHNA K", "24EC031": "DEEPAN VENKATESH B", "24EC032": "DEETHYA S L",
    "24EC033": "DHARSHANA K", "24EC034": "DHARSHINI C", "24EC035": "DHARSHINI D", "24EC036": "DHARUNAADHITYA S T",
    "24EC037": "DHINESH B", "24EC038": "DHYAN SANTHOSH K", "24EC039": "DIVYA SHREE P", "24EC040": "DURAI NAMASIVAYAM",
    "24EC041": "GOKUL RAJA M", "24EC042": "GOWDAM M", "24EC043": "GOWTHAM ARUL I", "24EC044": "GURU ASHMITHA R",
    "24EC045": "GURUPRASATH R", "24EC046": "GURUPRASSANNA P", "24EC047": "HAANIYAA FAHEEMAA M T", "24EC048": "HARESWA PATRICK",
    "24EC049": "HARI PRAKASH S", "24EC050": "HARIHARAN V", "24EC051": "HARIHARASUDAN A M", "24EC052": "HARINI E",
    "24EC053": "HARINI M V", "24EC054": "HARIPRASATH P", "24EC055": "HARSHITH V", "24EC056": "HEMA VARSHINI G S",
    "24EC057": "JAI VISAK S", "24EC058": "JAIPRASANTH J S", "24EC059": "JAYASHRI S", "24EC060": "JEEVA SANJAY S V",
    "24EC061": "JENOFA M", "24EC062": "JEYASRI J", "24EC063": "JEYASURIYA J", "24EC064": "JOSHUA ISRAEL S",
    "24EC065": "KABILAN V", "24EC066": "KAMALESH M", "24EC067": "KARTHIBAN S T", "24EC068": "KARTHICK NAVEEN S",
    "24EC069": "KAVIN KUMAR G S", "24EC070": "KAVIN SAKTHI B", "24EC071": "KAVIN V", "24EC072": "KAVINRAJ S",
    "24EC073": "KEERTHIKA R", "24EC074": "KEERTHISREE M", "24EC075": "KIRUTHIC E T", "24EC076": "KRISHNA KAND S",
    "24EC077": "LAKSANA A", "24EC078": "LAVANYA S", "24EC079": "LIGITH S", "24EC080": "LOGADHARSHINI S",
    "24EC081": "LOGESH B", "24EC082": "LOGESHWARAN S", "24EC083": "MADHAN SEKAR", "24EC084": "MAHIMA S",
    "24EC085": "MANIMOZHI N", "24EC086": "MANOJ V", "24EC087": "MARIES HARI BOSE B", "24EC088": "MAYILPRIYAN S",
    "24EC089": "MEGAVARTHINI M", "24EC090": "MITHUN ROHITH S K", "24EC091": "MOHAMMED IRFAN M", "24EC092": "MONISHA T R",
    "24EC093": "MOONISH G", "24EC094": "MOTHISWAR P", "24EC095": "MOUNISH S", "24EC096": "MUHIL T A",
    "24EC097": "MUKILAN M", "24EC098": "NAATHIRA BEGUM A", "24EC099": "NADHIYA K", "24EC100": "NAGALAKSHMI A",
    "24EC101": "NAREN KISHORE R", "24EC102": "NAVODIT N", "24EC103": "NAVYA M", "24EC104": "NISHANTH J",
    "24EC105": "NITHILAN M S", "24EC106": "NITHISHWARAN S", "24EC107": "NIVASHINI S", "24EC108": "PAVITHRA S",
    "24EC109": "POOJA S", "24EC110": "PRABHANJAN K", "24EC111": "PRADISH V", "24EC112": "PRADISHA M S",
    "24EC113": "PRAGADHESWAR G", "24EC114": "PRAJEEN S", "24EC115": "PRAJEETHA PRABHA T", "24EC116": "PRAKATHEESH S",
    "24EC117": "PRANAV J", "24EC118": "PRASANNA S", "24EC119": "PRAVEEN K", "24EC120": "PRAVEEN KANTH P",
    "24EC121": "PRAVIN A", "24EC122": "PRAVIN ARUN R J", "24EC123": "PRIYAN U", "24EC124": "RAHUL JEYASANTH J",
    "24EC125": "RAJASREE M", "24EC126": "RAKESH R", "24EC127": "RAMYA R", "24EC128": "RITHIK VARSHAN A R",
    "24EC129": "ROOBAK S", "24EC130": "RUPESH NAWIN S", "24EC131": "SABAREESHWARAN B", "24EC132": "SAI NITHIN R",
    "24EC133": "SAI PRATHEEP D", "24EC134": "SAKTHI S M", "24EC135": "SAKTHI VARADARAJ S", "24EC136": "SAMRUTHA S D",
    "24EC137": "SANDHIYA A", "24EC138": "SANJANA JENNIE R", "24EC139": "SANJAY KUMAR S", "24EC141": "SANJITH S",
    "24EC142": "SANTHIYA K", "24EC143": "SANTHOS M", "24EC144": "SARAJWANTH M", "24EC145": "SARMITHAA A",
    "24EC146": "SARNIKA G A", "24EC147": "SARNITHA B", "24EC148": "SASHRIKA T S", "24EC149": "SASMITHA T",
    "24EC150": "SHAJID M", "24EC151": "SHARUK SULTHAN M", "24EC152": "SHAZIA FAHMEEDA S", "24EC153": "SHREYA R",
    "24EC154": "SOWBARNIKA M", "24EC155": "SRIDHAR E", "24EC156": "SRIDHARAN S", "24EC157": "SRIKARTHICK J C",
    "24EC158": "SRIKAVINESH M", "24EC159": "SRIRAM K", "24EC160": "SRIVARTHINI T", "24EC161": "SUBANESH S",
    "24EC162": "SUBHAM KUMAR BEHERA", "24EC163": "SUDEEP KRISHNA V", "24EC164": "SUDHARSAN S", "24EC165": "SUDHARSANA R",
    "24EC166": "SUJAN G H", "24EC167": "SUNDARA KANNAN S", "24EC168": "SURYA J", "24EC169": "SURYA PRASATH S",
    "24EC170": "TANIISH SUGUMAR", "24EC171": "TEJASHRI A", "24EC172": "THANUSH E", "24EC173": "THANYA V",
    "24EC174": "THIRANESH M", "24EC175": "THRISHNA M", "24EC176": "VAIJAYANTHI G S", "24EC177": "VAISHNAVI S",
    "24EC178": "VAITHILINGAM S", "24EC179": "VARSHINI M", "24EC180": "VASANTHRAJ S", "24EC181": "VEERAMANI K",
    "24EC182": "VETHAVARSHINI K", "24EC183": "VETRI S B", "24EC184": "VIDHURAN C", "24EC185": "VIGNESH S",
    "24EC186": "VINISH P", "24EC187": "VISAGAN G", "24EC188": "VISHAL S", "24EC189": "VISHNU M",
    "24EC301": "DHANESH G", "24EC302": "DHARANEESH M", "24EC303": "DIVIT R J", "24EC304": "GURUBARAN G K",
    "24EC305": "KISHORE M", "24EC306": "LOGESHWARAN K C", "24EC307": "MADHU SURYA R", "24EC308": "MIDHUN S",
    "24EC309": "MOHAMMED YOUNUSH M", "24EC310": "ROHITH SARAVANA S", "24EC311": "SANJAY G",
    "24EC312": "SHARVAJITH M B", "24EC313": "SUBASRI M", "24EC314": "VASANTHAKUMAR A", "24EC315": "VIBEN NOBAL P"
};

async function seedDatabase() {
    console.log("[SEED] Connecting to MySQL...");
    const pool = mysql.createPool({
        host: 'localhost',
        user: 'root', // Keep this as 'root' based on your previous config
        password: process.env.DB_PASSWORD || 'root', // Modify if your local password differs
        database: 'attendance_db'
    });

    try {
        let insertedCount = 0;
        
        for (const [rollNumber, fullName] of Object.entries(studentManifest)) {
            // Converts '24EC001' to '001.png'
            const rawNumber = rollNumber.replace('24EC', '');
            const photoPath = `/registered_students/${rawNumber}.png`;

            // INSERT IGNORE ensures we don't duplicate or overwrite manually modified records
            const [result] = await pool.query(
                `INSERT IGNORE INTO students 
                (roll_number, full_name, class, section, department, year, photo_path) 
                VALUES (?, ?, 'B.E', 'A', 'ECE', 2, ?)`,
                [rollNumber, fullName, photoPath]
            );

            if (result.affectedRows > 0) insertedCount++;
        }

        console.log(`[SUCCESS] Database Seeded! Inserted ${insertedCount} new student records.`);
        console.log("[SUCCESS] All profiles now properly mapped to Class: B.E and 001.png formats.");
    } catch (error) {
        console.error("[ERROR] Failed to seed database:", error);
    } finally {
        await pool.end();
    }
}

seedDatabase();