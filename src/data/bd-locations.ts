/**
 * Bangladesh administrative divisions, districts, and upazilas/thanas.
 * Used for structured delivery address selection at checkout.
 */

export interface Upazila {
  name: string;
}

export interface District {
  name: string;
  upazilas: string[];
}

export interface Division {
  name: string;
  districts: District[];
}

export const divisions: Division[] = [
  {
    name: "Sylhet",
    districts: [
      {
        name: "Sylhet",
        upazilas: [
          "Sylhet Sadar",
          "Beanibazar",
          "Bishwanath",
          "Companiganj",
          "Fenchuganj",
          "Golapganj",
          "Gowainghat",
          "Jaintiapur",
          "Kanaighat",
          "Osmani Nagar",
          "South Surma",
          "Zakiganj",
          "Balaganj",
        ],
      },
      {
        name: "Moulvibazar",
        upazilas: [
          "Moulvibazar Sadar",
          "Barlekha",
          "Juri",
          "Kamalganj",
          "Kulaura",
          "Rajnagar",
          "Sreemangal",
        ],
      },
      {
        name: "Habiganj",
        upazilas: [
          "Habiganj Sadar",
          "Ajmiriganj",
          "Baniachong",
          "Bahubal",
          "Chunarughat",
          "Lakhai",
          "Madhabpur",
          "Nabiganj",
        ],
      },
      {
        name: "Sunamganj",
        upazilas: [
          "Sunamganj Sadar",
          "Bishwambarpur",
          "Chhatak",
          "Derai",
          "Dharampasha",
          "Dowarabazar",
          "Jagannathpur",
          "Jamalganj",
          "Sullah",
          "Tahirpur",
        ],
      },
    ],
  },
  {
    name: "Dhaka",
    districts: [
      {
        name: "Dhaka",
        upazilas: [
          "Dhanmondi",
          "Gulshan",
          "Mirpur",
          "Mohammadpur",
          "Motijheel",
          "Uttara",
          "Tejgaon",
          "Khilgaon",
          "Demra",
          "Keraniganj",
          "Savar",
          "Dohar",
          "Nawabganj",
          "Lalbagh",
          "Rayer Bazar",
        ],
      },
      {
        name: "Gazipur",
        upazilas: ["Gazipur Sadar", "Kaliakair", "Kaliganj", "Kapasia", "Sreepur", "Tongi"],
      },
      {
        name: "Narayanganj",
        upazilas: ["Narayanganj Sadar", "Araihazar", "Bandar", "Rupganj", "Sonargaon"],
      },
      {
        name: "Manikganj",
        upazilas: ["Manikganj Sadar", "Daulatpur", "Ghior", "Harirampur", "Saturia", "Shivalaya", "Singair"],
      },
      {
        name: "Munshiganj",
        upazilas: ["Munshiganj Sadar", "Gazaria", "Lohajang", "Sirajdikhan", "Sreenagar", "Tongibari"],
      },
      {
        name: "Narsingdi",
        upazilas: ["Narsingdi Sadar", "Belabo", "Monohardi", "Palash", "Raipura", "Shibpur"],
      },
      {
        name: "Faridpur",
        upazilas: ["Faridpur Sadar", "Alfadanga", "Bhanga", "Boalmari", "Charbhadrasan", "Madhukhali", "Nagarkanda", "Sadarpur", "Saltha"],
      },
      {
        name: "Kishoreganj",
        upazilas: ["Kishoreganj Sadar", "Austagram", "Bajitpur", "Bhairab", "Hossainpur", "Itna", "Karimganj", "Katiadi", "Kuliarchar", "Mithamain", "Nikli", "Pakundia", "Tarail"],
      },
      {
        name: "Tangail",
        upazilas: ["Tangail Sadar", "Basail", "Bhuapur", "Delduar", "Dhanbari", "Ghatail", "Gopalpur", "Kalihati", "Madhupur", "Mirzapur", "Nagarpur", "Sakhipur"],
      },
    ],
  },
  {
    name: "Chattogram",
    districts: [
      {
        name: "Chattogram",
        upazilas: [
          "Kotwali",
          "Pahartali",
          "Panchlaish",
          "Bayazid",
          "Halishahar",
          "Chandgaon",
          "Double Mooring",
          "Anwara",
          "Boalkhali",
          "Chandanaish",
          "Fatikchhari",
          "Hathazari",
          "Karnaphuli",
          "Lohagara",
          "Mirsharai",
          "Patiya",
          "Rangunia",
          "Raozan",
          "Sandwip",
          "Satkania",
          "Sitakunda",
        ],
      },
      {
        name: "Cox's Bazar",
        upazilas: ["Cox's Bazar Sadar", "Chakaria", "Kutubdia", "Maheshkhali", "Ramu", "Teknaf", "Ukhia", "Pekua"],
      },
      {
        name: "Comilla",
        upazilas: ["Comilla Sadar", "Barura", "Brahmanpara", "Burichang", "Chandina", "Chauddagram", "Daudkandi", "Debidwar", "Homna", "Laksam", "Meghna", "Monohorgonj", "Muradnagar", "Nangalkot", "Titas"],
      },
      {
        name: "Feni",
        upazilas: ["Feni Sadar", "Chhagalnaiya", "Daganbhuiyan", "Parshuram", "Sonagazi", "Fulgazi"],
      },
      {
        name: "Noakhali",
        upazilas: ["Noakhali Sadar", "Begumganj", "Chatkhil", "Companiganj", "Hatiya", "Kabir Hat", "Senbagh", "Sonaimuri", "Subarnachar"],
      },
      {
        name: "Lakshmipur",
        upazilas: ["Lakshmipur Sadar", "Kamalnagar", "Ramganj", "Ramgati", "Roypur"],
      },
      {
        name: "Chandpur",
        upazilas: ["Chandpur Sadar", "Faridganj", "Haimchar", "Hajiganj", "Kachua", "Matlab Dakshin", "Matlab Uttar", "Shahrasti"],
      },
      {
        name: "Bandarban",
        upazilas: ["Bandarban Sadar", "Alikadam", "Lama", "Naikhongchhari", "Rowangchhari", "Ruma", "Thanchi"],
      },
      {
        name: "Khagrachhari",
        upazilas: ["Khagrachhari Sadar", "Dighinala", "Lakshmichhari", "Mahalchhari", "Manikchhari", "Matiranga", "Panchhari", "Ramgarh"],
      },
      {
        name: "Rangamati",
        upazilas: ["Rangamati Sadar", "Bagaichhari", "Barkal", "Belaichhari", "Juraichhari", "Kaptai", "Kawkhali", "Langadu", "Naniarchar", "Rajasthali"],
      },
    ],
  },
  {
    name: "Rajshahi",
    districts: [
      {
        name: "Rajshahi",
        upazilas: ["Boalia", "Rajpara", "Shah Makhdum", "Motihar", "Bagha", "Bagmara", "Charghat", "Durgapur", "Godagari", "Mohanpur", "Paba", "Puthia", "Tanore"],
      },
      {
        name: "Bogura",
        upazilas: ["Bogura Sadar", "Adamdighi", "Dhunat", "Dhupchanchia", "Gabtali", "Kahaloo", "Nandigram", "Sariakandi", "Shajahanpur", "Sherpur", "Shibganj", "Sonatola"],
      },
      {
        name: "Natore",
        upazilas: ["Natore Sadar", "Bagatipara", "Baraigram", "Gurudaspur", "Lalpur", "Singra"],
      },
      {
        name: "Naogaon",
        upazilas: ["Naogaon Sadar", "Atrai", "Badalgachhi", "Dhamoirhat", "Manda", "Mahadebpur", "Niamatpur", "Patnitala", "Porsha", "Raninagar", "Sapahar"],
      },
      {
        name: "Chapainawabganj",
        upazilas: ["Chapainawabganj Sadar", "Bholahat", "Gomastapur", "Nachole", "Shibganj"],
      },
      {
        name: "Pabna",
        upazilas: ["Pabna Sadar", "Atgharia", "Bera", "Bhangura", "Chatmohar", "Faridpur", "Ishwardi", "Santhia", "Sujanagar"],
      },
      {
        name: "Sirajganj",
        upazilas: ["Sirajganj Sadar", "Belkuchi", "Chauhali", "Kamarkhanda", "Kazipur", "Raiganj", "Shahjadpur", "Tarash", "Ullapara"],
      },
    ],
  },
  {
    name: "Khulna",
    districts: [
      {
        name: "Khulna",
        upazilas: ["Khulna Sadar", "Batiaghata", "Dacope", "Dumuria", "Dighalia", "Koyra", "Paikgachha", "Phultala", "Rupsa", "Terokhada"],
      },
      {
        name: "Jessore",
        upazilas: ["Jessore Sadar", "Abhaynagar", "Bagherpara", "Chaugachha", "Jhikargachha", "Keshabpur", "Manirampur", "Sharsha"],
      },
      {
        name: "Satkhira",
        upazilas: ["Satkhira Sadar", "Assasuni", "Debhata", "Kalaroa", "Kaliganj", "Shyamnagar", "Tala"],
      },
      {
        name: "Bagerhat",
        upazilas: ["Bagerhat Sadar", "Chitalmari", "Fakirhat", "Kachua", "Mollahat", "Mongla", "Morrelganj", "Rampal", "Sarankhola"],
      },
      {
        name: "Narail",
        upazilas: ["Narail Sadar", "Kalia", "Lohagara"],
      },
      {
        name: "Magura",
        upazilas: ["Magura Sadar", "Mohammadpur", "Shalikha", "Sreepur"],
      },
      {
        name: "Meherpur",
        upazilas: ["Meherpur Sadar", "Gangni", "Mujibnagar"],
      },
      {
        name: "Chuadanga",
        upazilas: ["Chuadanga Sadar", "Alamdanga", "Damurhuda", "Jibannagar"],
      },
      {
        name: "Jhenaidah",
        upazilas: ["Jhenaidah Sadar", "Harinakunda", "Kaliganj", "Kotchandpur", "Maheshpur", "Shailkupa"],
      },
      {
        name: "Kushtia",
        upazilas: ["Kushtia Sadar", "Bheramara", "Daulatpur", "Khoksa", "Kumarkhali", "Mirpur"],
      },
    ],
  },
  {
    name: "Barisal",
    districts: [
      {
        name: "Barisal",
        upazilas: ["Barisal Sadar", "Agailjhara", "Babuganj", "Bakerganj", "Banaripara", "Gauranadi", "Hizla", "Mehendiganj", "Muladi", "Wazirpur"],
      },
      {
        name: "Bhola",
        upazilas: ["Bhola Sadar", "Burhanuddin", "Char Fasson", "Daulatkhan", "Lalmohan", "Manpura", "Tazumuddin"],
      },
      {
        name: "Patuakhali",
        upazilas: ["Patuakhali Sadar", "Bauphal", "Dashmina", "Dumki", "Galachipa", "Kalapara", "Mirzaganj", "Rangabali"],
      },
      {
        name: "Pirojpur",
        upazilas: ["Pirojpur Sadar", "Bhandaria", "Kawkhali", "Mathbaria", "Nazirpur", "Nesarabad", "Zianagar"],
      },
      {
        name: "Jhalokati",
        upazilas: ["Jhalokati Sadar", "Kanthalia", "Nalchity", "Rajapur"],
      },
      {
        name: "Barguna",
        upazilas: ["Barguna Sadar", "Amtali", "Bamna", "Betagi", "Patharghata", "Taltali"],
      },
    ],
  },
  {
    name: "Rangpur",
    districts: [
      {
        name: "Rangpur",
        upazilas: ["Rangpur Sadar", "Badarganj", "Gangachara", "Kaunia", "Mithapukur", "Pirgachha", "Pirganj", "Taraganj"],
      },
      {
        name: "Dinajpur",
        upazilas: ["Dinajpur Sadar", "Birampur", "Birganj", "Biral", "Bochaganj", "Chirirbandar", "Fulbari", "Ghoraghat", "Hakimpur", "Kaharole", "Khansama", "Nawabganj", "Parbatipur"],
      },
      {
        name: "Gaibandha",
        upazilas: ["Gaibandha Sadar", "Fulchhari", "Gobindaganj", "Palashbari", "Sadullapur", "Saghata", "Sundarganj"],
      },
      {
        name: "Kurigram",
        upazilas: ["Kurigram Sadar", "Bhurungamari", "Char Rajibpur", "Chilmari", "Nageshwari", "Phulbari", "Rajarhat", "Rowmari", "Ulipur"],
      },
      {
        name: "Lalmonirhat",
        upazilas: ["Lalmonirhat Sadar", "Aditmari", "Hatibandha", "Kaliganj", "Patgram"],
      },
      {
        name: "Nilphamari",
        upazilas: ["Nilphamari Sadar", "Dimla", "Domar", "Jaldhaka", "Kishoreganj", "Saidpur"],
      },
      {
        name: "Panchagarh",
        upazilas: ["Panchagarh Sadar", "Atwari", "Boda", "Debiganj", "Tetulia"],
      },
      {
        name: "Thakurgaon",
        upazilas: ["Thakurgaon Sadar", "Baliadangi", "Haripur", "Pirganj", "Ranisankail"],
      },
    ],
  },
  {
    name: "Mymensingh",
    districts: [
      {
        name: "Mymensingh",
        upazilas: ["Mymensingh Sadar", "Bhaluka", "Dhobaura", "Fulbaria", "Gaffargaon", "Gauripur", "Haluaghat", "Ishwarganj", "Muktagachha", "Nandail", "Phulpur", "Trishal"],
      },
      {
        name: "Jamalpur",
        upazilas: ["Jamalpur Sadar", "Baksiganj", "Dewanganj", "Islampur", "Madarganj", "Melandaha", "Sarishabari"],
      },
      {
        name: "Sherpur",
        upazilas: ["Sherpur Sadar", "Jhenaigati", "Nakla", "Nalitabari", "Sreebardi"],
      },
      {
        name: "Netrokona",
        upazilas: ["Netrokona Sadar", "Atpara", "Barhatta", "Durgapur", "Kalmakanda", "Kendua", "Khaliajuri", "Madan", "Mohanganj", "Purbadhala"],
      },
    ],
  },
];

/** Flat map for quick district lookup */
export const districtByName: Record<string, District & { division: string }> = {};
for (const div of divisions) {
  for (const dist of div.districts) {
    districtByName[dist.name] = { ...dist, division: div.name };
  }
}
