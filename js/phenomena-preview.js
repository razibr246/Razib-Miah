import * as THREE from '../assets/vendor/three.module.js';

// Self-contained Three.js PBR 3D preview of PHENOMENA: The Living Atlas (Bangladesh / বাংলাদেশ).
// Embeds simplified geoBoundaries ADM1 & Natural Earth river polylines so static hosting needs zero API calls.

const GIS_DATA = {"divs":[{"slug":"chattogram","polys":[[[91.89,21.791],[91.901,21.879],[91.89,21.921],[91.831,21.916],[91.853,21.873],[91.839,21.778],[91.89,21.791]],[[91.236,22.65],[91.245,22.581],[91.312,22.547],[91.309,22.62],[91.236,22.65]],[[91.467,22.601],[91.429,22.646],[91.335,22.671],[91.396,22.599],[91.402,22.531],[91.387,22.46],[91.478,22.404],[91.513,22.345],[91.57,22.39],[91.543,22.507],[91.467,22.601]],[[91.054,22.723],[91.075,22.649],[91.073,22.596],[91.1,22.57],[91.155,22.569],[91.189,22.611],[91.165,22.663],[91.107,22.711],[91.054,22.723]],[[91.311,22.691],[91.246,22.742],[91.197,22.765],[91.243,22.708],[91.286,22.686],[91.311,22.691]],[[91.318,22.766],[91.346,22.733],[91.381,22.735],[91.35,22.765],[91.318,22.766]],[[91.307,24.207],[91.258,24.244],[91.181,24.243],[91.135,24.234],[91.094,24.201],[91.039,24.185],[91.066,24.113],[91.001,24.034],[90.992,23.965],[90.918,23.874],[90.771,23.851],[90.759,23.791],[90.734,23.708],[90.676,23.671],[90.709,23.525],[90.626,23.494],[90.595,23.416],[90.601,23.38],[90.636,23.347],[90.654,23.31],[90.66,23.256],[90.577,23.139],[90.586,23.061],[90.676,22.963],[90.713,22.945],[90.786,22.869],[90.82,22.754],[90.939,22.566],[91.014,22.504],[91.041,22.449],[91.06,22.329],[91.021,22.12],[91.123,22.111],[91.15,22.176],[91.141,22.386],[91.134,22.428],[91.109,22.473],[91.02,22.548],[91.047,22.633],[90.983,22.828],[91.067,22.797],[91.137,22.805],[91.173,22.838],[91.324,22.779],[91.353,22.817],[91.414,22.773],[91.481,22.771],[91.527,22.697],[91.667,22.547],[91.752,22.377],[91.759,22.305],[91.915,22.05],[91.935,21.916],[91.925,21.792],[91.897,21.708],[91.909,21.503],[92.009,21.499],[92.002,21.381],[92.051,21.262],[92.069,21.161],[92.203,20.973],[92.236,20.88],[92.358,20.728],[92.299,20.955],[92.272,21.004],[92.286,21.038],[92.28,21.076],[92.208,21.163],[92.232,21.206],[92.224,21.328],[92.266,21.367],[92.286,21.418],[92.331,21.416],[92.352,21.467],[92.458,21.354],[92.501,21.353],[92.548,21.371],[92.573,21.302],[92.606,21.246],[92.641,21.248],[92.691,21.303],[92.624,21.517],[92.609,21.768],[92.647,21.894],[92.574,22.143],[92.606,22.125],[92.612,22.218],[92.538,22.556],[92.531,22.732],[92.467,22.784],[92.47,22.86],[92.458,22.896],[92.391,22.953],[92.389,23.023],[92.367,23.145],[92.362,23.249],[92.401,23.311],[92.373,23.338],[92.387,23.382],[92.324,23.481],[92.313,23.578],[92.284,23.655],[92.292,23.712],[92.266,23.745],[92.239,23.713],[92.223,23.659],[92.219,23.724],[92.172,23.755],[92.106,23.719],[92.074,23.66],[92.019,23.677],[91.986,23.743],[91.926,23.72],[91.968,23.544],[91.954,23.445],[91.884,23.45],[91.784,23.292],[91.785,23.236],[91.822,23.166],[91.813,23.107],[91.736,23.014],[91.702,22.99],[91.639,22.975],[91.586,22.972],[91.541,23.012],[91.516,23.162],[91.444,23.267],[91.409,23.27],[91.392,23.161],[91.409,23.082],[91.355,23.115],[91.334,23.16],[91.328,23.251],[91.293,23.365],[91.239,23.49],[91.19,23.548],[91.164,23.609],[91.195,23.671],[91.192,23.714],[91.173,23.746],[91.232,23.783],[91.236,23.949],[91.295,24.003],[91.31,24.043],[91.285,24.117],[91.291,24.18],[91.307,24.207]]]},{"slug":"barishal","polys":[[[89.946,22.834],[89.94,22.766],[89.896,22.711],[89.958,22.674],[89.961,22.604],[89.981,22.538],[89.942,22.493],[89.961,22.463],[89.919,22.422],[89.905,22.384],[89.91,22.336],[89.875,22.283],[89.919,22.172],[89.93,22.064],[89.958,21.996],[89.989,22.048],[90.015,22.079],[90.017,22.01],[90.077,21.977],[90.026,21.935],[90.027,21.892],[90.03,21.841],[90.091,21.825],[90.142,21.793],[90.187,21.788],[90.268,21.822],[90.271,21.877],[90.323,21.941],[90.33,22.027],[90.39,22.094],[90.514,22.076],[90.559,22.11],[90.557,22.145],[90.647,22.384],[90.642,22.436],[90.589,22.459],[90.589,22.535],[90.524,22.585],[90.501,22.676],[90.533,22.706],[90.679,22.836],[90.673,22.885],[90.507,22.964],[90.415,23.027],[90.34,22.977],[90.282,22.977],[90.229,22.99],[90.211,23.037],[90.174,23.045],[90.12,23.024],[90.063,22.958],[90.042,22.911],[89.946,22.834]],[[90.551,21.847],[90.572,21.885],[90.558,21.948],[90.509,21.877],[90.551,21.847]],[[90.662,21.904],[90.645,21.949],[90.624,21.916],[90.662,21.904]],[[90.468,21.934],[90.475,21.995],[90.397,22.06],[90.35,21.957],[90.317,21.837],[90.375,21.916],[90.435,21.901],[90.468,21.934]],[[90.521,21.959],[90.565,22.016],[90.561,22.054],[90.507,22.036],[90.512,21.956],[90.521,21.959]],[[90.963,22.167],[90.959,22.235],[90.99,22.33],[90.97,22.36],[90.922,22.187],[90.951,22.131],[90.963,22.167]],[[90.637,21.997],[90.778,22.089],[90.833,22.159],[90.838,22.256],[90.869,22.342],[90.865,22.392],[90.891,22.486],[90.845,22.529],[90.775,22.616],[90.727,22.787],[90.662,22.78],[90.602,22.729],[90.569,22.66],[90.628,22.564],[90.676,22.399],[90.669,22.227],[90.603,22.153],[90.623,22.09],[90.609,22.045],[90.618,22.002],[90.637,21.997]]]},{"slug":"khulna","polys":[[[89.255,23.912],[89.254,23.956],[89.208,23.966],[89.197,23.932],[89.091,23.964],[88.974,24.13],[88.869,24.122],[88.807,24.132],[88.753,24.183],[88.711,24.189],[88.699,24.136],[88.706,24.096],[88.744,24.054],[88.729,24.017],[88.746,23.925],[88.662,23.875],[88.624,23.889],[88.592,23.869],[88.614,23.806],[88.576,23.787],[88.595,23.754],[88.573,23.709],[88.586,23.672],[88.64,23.603],[88.701,23.532],[88.761,23.495],[88.778,23.458],[88.741,23.412],[88.729,23.264],[88.79,23.228],[88.83,23.252],[88.972,23.206],[88.927,23.133],[88.873,23.11],[88.902,23.037],[88.867,22.981],[88.9,22.925],[88.957,22.842],[88.921,22.775],[88.964,22.698],[88.935,22.648],[88.966,22.603],[88.958,22.558],[89.006,22.468],[88.994,22.361],[89.008,22.294],[89.085,22.207],[89.096,22.157],[89.037,22.094],[89.098,21.987],[89.098,21.897],[89.149,21.787],[89.203,21.778],[89.214,21.728],[89.24,21.698],[89.204,21.654],[89.225,21.623],[89.3,21.643],[89.297,21.76],[89.34,21.893],[89.376,21.897],[89.346,21.82],[89.407,21.705],[89.451,21.723],[89.494,21.791],[89.455,21.835],[89.511,21.913],[89.534,21.996],[89.562,21.931],[89.545,21.775],[89.584,21.7],[89.625,21.707],[89.605,21.751],[89.7,21.753],[89.67,21.825],[89.809,21.815],[89.852,21.825],[89.874,21.859],[89.865,22.085],[89.896,22.109],[89.9,22.229],[89.875,22.283],[89.91,22.336],[89.905,22.384],[89.919,22.422],[89.961,22.463],[89.942,22.493],[89.981,22.538],[89.961,22.604],[89.958,22.674],[89.896,22.711],[89.94,22.766],[89.946,22.834],[89.905,22.849],[89.856,22.844],[89.817,22.875],[89.813,22.945],[89.779,22.997],[89.737,23.055],[89.678,23.108],[89.752,23.141],[89.69,23.172],[89.693,23.207],[89.631,23.235],[89.654,23.276],[89.613,23.296],[89.582,23.36],[89.594,23.42],[89.587,23.47],[89.503,23.5],[89.508,23.544],[89.424,23.676],[89.381,23.663],[89.33,23.689],[89.305,23.726],[89.327,23.829],[89.314,23.864],[89.259,23.89],[89.255,23.912]],[[89.357,21.689],[89.348,21.731],[89.317,21.749],[89.319,21.712],[89.357,21.689]]]},{"slug":"rajshahi","polys":[[[89.799,24.579],[89.797,24.652],[89.818,24.694],[89.809,24.736],[89.754,24.813],[89.689,24.838],[89.698,24.886],[89.661,24.983],[89.673,25.063],[89.636,25.043],[89.551,25.029],[89.377,25.06],[89.227,25.124],[89.175,25.176],[89.182,25.217],[89.035,25.248],[88.99,25.271],[88.942,25.255],[88.933,25.183],[88.843,25.201],[88.781,25.178],[88.697,25.209],[88.597,25.201],[88.536,25.18],[88.503,25.207],[88.448,25.193],[88.454,25.143],[88.438,25.079],[88.436,25.023],[88.387,24.958],[88.333,24.938],[88.333,24.875],[88.297,24.869],[88.262,24.886],[88.225,24.947],[88.175,24.963],[88.119,24.919],[88.161,24.866],[88.102,24.814],[88.068,24.775],[88.05,24.72],[88.021,24.685],[88.097,24.59],[88.097,24.539],[88.188,24.469],[88.293,24.454],[88.532,24.315],[88.587,24.324],[88.627,24.303],[88.668,24.336],[88.707,24.31],[88.73,24.266],[88.711,24.189],[88.753,24.183],[88.807,24.132],[88.869,24.122],[88.974,24.13],[89.091,23.964],[89.185,23.932],[89.208,23.966],[89.254,23.956],[89.255,23.912],[89.338,23.904],[89.407,23.879],[89.437,23.859],[89.464,23.806],[89.505,23.79],[89.547,23.796],[89.576,23.821],[89.641,23.771],[89.732,23.76],[89.794,23.765],[89.787,23.86],[89.759,23.927],[89.718,23.974],[89.8,24.03],[89.809,24.073],[89.798,24.28],[89.761,24.359],[89.761,24.408],[89.737,24.436],[89.754,24.492],[89.74,24.526],[89.799,24.579]]]},{"slug":"rangpur","polys":[[[89.827,25.356],[89.819,25.401],[89.863,25.585],[89.867,25.662],[89.823,25.729],[89.847,25.767],[89.816,25.825],[89.839,25.874],[89.883,25.921],[89.822,25.952],[89.856,25.976],[89.809,26.022],[89.794,26.081],[89.741,26.154],[89.675,26.149],[89.679,26.215],[89.644,26.227],[89.592,26.158],[89.59,26.092],[89.633,26.107],[89.642,26.056],[89.563,26.025],[89.565,25.99],[89.576,25.95],[89.536,25.981],[89.459,25.996],[89.424,26.042],[89.405,26.003],[89.25,26.058],[89.23,26.102],[89.159,26.132],[89.133,26.168],[89.134,26.232],[89.1,26.261],[89.146,26.305],[89.084,26.326],[89.084,26.362],[89.019,26.395],[88.951,26.438],[88.906,26.413],[88.884,26.374],[88.913,26.34],[88.976,26.332],[88.971,26.286],[89.01,26.283],[89.046,26.231],[88.958,26.227],[88.912,26.268],[88.859,26.25],[88.855,26.209],[88.807,26.25],[88.812,26.289],[88.748,26.306],[88.7,26.335],[88.69,26.387],[88.627,26.416],[88.601,26.467],[88.585,26.433],[88.546,26.445],[88.516,26.489],[88.479,26.518],[88.426,26.528],[88.413,26.621],[88.372,26.583],[88.352,26.524],[88.325,26.496],[88.316,26.443],[88.349,26.428],[88.367,26.462],[88.405,26.454],[88.451,26.444],[88.503,26.357],[88.442,26.352],[88.395,26.296],[88.349,26.288],[88.333,26.249],[88.346,26.212],[88.258,26.171],[88.217,26.14],[88.172,26.116],[88.15,26.077],[88.172,26.04],[88.159,25.994],[88.119,25.986],[88.107,25.94],[88.088,25.817],[88.149,25.769],[88.174,25.796],[88.214,25.778],[88.238,25.807],[88.359,25.689],[88.427,25.649],[88.438,25.586],[88.486,25.566],[88.501,25.534],[88.547,25.502],[88.606,25.502],[88.681,25.477],[88.749,25.498],[88.782,25.518],[88.815,25.401],[88.87,25.329],[88.958,25.306],[88.967,25.27],[89.182,25.217],[89.175,25.176],[89.227,25.124],[89.377,25.06],[89.551,25.029],[89.636,25.043],[89.673,25.063],[89.685,25.135],[89.721,25.193],[89.773,25.232],[89.779,25.298],[89.766,25.368],[89.827,25.356]]]},{"slug":"mymensingh","polys":[[[91.194,24.64],[91.236,24.658],[91.26,24.693],[91.176,24.758],[91.217,24.817],[91.159,24.817],[91.137,24.87],[91.003,24.911],[90.967,25.011],[90.986,25.116],[90.977,25.172],[90.78,25.185],[90.69,25.17],[90.552,25.177],[90.385,25.168],[90.129,25.238],[89.932,25.319],[89.857,25.302],[89.829,25.354],[89.79,25.391],[89.779,25.298],[89.773,25.232],[89.721,25.193],[89.685,25.135],[89.661,24.983],[89.698,24.886],[89.689,24.838],[89.754,24.813],[89.799,24.765],[89.818,24.694],[89.797,24.652],[89.799,24.579],[89.832,24.598],[89.875,24.649],[89.895,24.75],[89.935,24.765],[89.99,24.727],[90.048,24.79],[90.088,24.792],[90.134,24.735],[90.153,24.637],[90.144,24.594],[90.206,24.524],[90.248,24.501],[90.233,24.466],[90.259,24.413],[90.259,24.338],[90.314,24.284],[90.481,24.346],[90.549,24.319],[90.586,24.282],[90.645,24.289],[90.669,24.325],[90.651,24.363],[90.673,24.429],[90.607,24.477],[90.707,24.499],[90.834,24.536],[90.9,24.591],[91.025,24.601],[91.194,24.64]]]},{"slug":"sylhet","polys":[[[91.295,24.003],[91.368,23.992],[91.403,24.062],[91.382,24.117],[91.544,24.082],[91.628,24.087],[91.642,24.154],[91.635,24.209],[91.751,24.16],[91.758,24.232],[91.886,24.18],[91.926,24.22],[91.923,24.342],[91.992,24.352],[91.992,24.397],[92.095,24.395],[92.16,24.422],[92.131,24.531],[92.195,24.598],[92.198,24.638],[92.235,24.721],[92.283,24.775],[92.272,24.849],[92.323,24.878],[92.477,24.892],[92.489,24.926],[92.481,24.976],[92.434,24.995],[92.355,25.07],[92.336,25.107],[92.253,25.111],[92.087,25.213],[91.848,25.176],[91.754,25.184],[91.675,25.151],[91.591,25.179],[91.5,25.15],[91.39,25.193],[91.335,25.179],[91.276,25.216],[91.029,25.198],[90.977,25.172],[90.986,25.116],[90.967,25.011],[91.003,24.911],[91.137,24.87],[91.159,24.817],[91.217,24.817],[91.176,24.758],[91.26,24.693],[91.236,24.658],[91.194,24.64],[91.212,24.594],[91.239,24.564],[91.178,24.505],[91.2,24.47],[91.243,24.464],[91.224,24.432],[91.257,24.4],[91.241,24.343],[91.175,24.305],[91.215,24.244],[91.31,24.231],[91.285,24.152],[91.291,24.085],[91.31,24.043],[91.295,24.003]]]},{"slug":"dhaka","polys":[[[91.215,24.244],[91.201,24.282],[91.241,24.343],[91.228,24.382],[91.224,24.432],[91.243,24.464],[91.2,24.47],[91.162,24.483],[91.236,24.533],[91.212,24.594],[91.192,24.642],[91.154,24.623],[90.9,24.591],[90.834,24.536],[90.707,24.499],[90.615,24.508],[90.67,24.443],[90.651,24.363],[90.669,24.325],[90.645,24.289],[90.586,24.282],[90.549,24.319],[90.481,24.346],[90.314,24.284],[90.272,24.309],[90.259,24.413],[90.233,24.466],[90.248,24.501],[90.206,24.524],[90.144,24.594],[90.153,24.637],[90.134,24.735],[90.088,24.792],[90.048,24.79],[89.99,24.727],[89.935,24.765],[89.895,24.75],[89.875,24.649],[89.843,24.624],[89.748,24.544],[89.754,24.492],[89.737,24.436],[89.761,24.408],[89.761,24.359],[89.798,24.28],[89.809,24.073],[89.8,24.03],[89.718,23.974],[89.759,23.927],[89.787,23.86],[89.794,23.765],[89.641,23.771],[89.576,23.821],[89.547,23.796],[89.505,23.79],[89.464,23.806],[89.437,23.859],[89.407,23.879],[89.337,23.895],[89.255,23.912],[89.314,23.864],[89.327,23.829],[89.305,23.726],[89.33,23.689],[89.381,23.663],[89.424,23.676],[89.508,23.544],[89.503,23.5],[89.587,23.47],[89.594,23.42],[89.582,23.36],[89.613,23.296],[89.654,23.276],[89.631,23.235],[89.675,23.225],[89.69,23.172],[89.74,23.17],[89.682,23.119],[89.737,23.055],[89.752,23.014],[89.813,22.945],[89.817,22.875],[89.856,22.844],[89.905,22.849],[89.946,22.834],[90.042,22.911],[90.063,22.958],[90.12,23.024],[90.174,23.045],[90.211,23.037],[90.229,22.99],[90.34,22.977],[90.447,23.039],[90.498,23.092],[90.56,23.043],[90.577,23.139],[90.66,23.256],[90.654,23.31],[90.636,23.347],[90.601,23.38],[90.595,23.416],[90.626,23.494],[90.687,23.503],[90.666,23.646],[90.734,23.708],[90.737,23.768],[90.771,23.851],[90.918,23.874],[90.968,23.951],[91.001,24.034],[91.061,24.079],[91.039,24.185],[91.094,24.201],[91.135,24.234],[91.215,24.244]]]}],"rivs":[{"name":"Jamuna River","lines":[[[89.76,25.98],[89.72,25.68],[89.64,25.35],[89.63,25.02],[89.74,24.68],[89.79,24.38],[89.77,24.08],[89.76,23.82]]]},{"name":"Padma River","lines":[[[88.12,24.63],[88.45,24.42],[88.62,24.35],[88.95,24.16],[89.18,24.05],[89.49,23.91],[89.76,23.82],[90.02,23.62],[90.34,23.43],[90.62,23.25]]]},{"name":"Meghna River","lines":[[[90.98,24.06],[90.82,23.92],[90.69,23.71],[90.63,23.48],[90.62,23.25],[90.67,22.95],[90.78,22.65],[90.92,22.35],[91.05,22.05]]]},{"name":"Teesta River","lines":[[[88.98,26.27],[89.15,26.13],[89.38,25.95],[89.56,25.78],[89.68,25.62]]]},{"name":"Old Brahmaputra River","lines":[[[89.72,25.32],[89.94,25.12],[90.18,24.92],[90.41,24.75],[90.61,24.48],[90.84,24.22],[90.98,24.06]]]},{"name":"Surma River","lines":[[[92.41,24.88],[92.18,24.92],[91.87,24.89],[91.62,24.98],[91.39,25.06],[91.22,24.82],[91.12,24.45],[90.98,24.06]]]},{"name":"Karnaphuli River","lines":[[[92.34,22.86],[92.22,22.66],[92.14,22.49],[91.98,22.41],[91.84,22.33],[91.8,22.22]]]},{"name":"Kirtonkhola River","lines":[[[90.44,22.92],[90.39,22.79],[90.37,22.7],[90.35,22.54],[90.33,22.32],[90.28,22.05]]]},{"name":"Rupsha-Bhairab & Pussur River","lines":[[[89.42,23.16],[89.52,22.95],[89.57,22.82],[89.59,22.63],[89.58,22.41],[89.54,22.15],[89.51,21.82]]]},{"name":"Gorai-Madhumati River","lines":[[[89.18,23.95],[89.31,23.72],[89.51,23.48],[89.68,23.22],[89.84,22.92],[89.96,22.58],[89.99,22.15]]]}]};

const DIVISIONS = [
  {
    slug: 'chattogram',
    order: 1,
    lat: 22.3569,
    lon: 91.7832,
    districts: 11,
    nameEn: 'Chattogram',
    nameBn: 'চট্টগ্রাম',
    subEn: 'Maritime Gateway & Hill Tracts',
    subBn: 'সমুদ্রবন্দর ও পার্বত্য প্রকৃতি',
    landmarkEn: 'Chattogram Maritime Port & Andarkilla Shahi Mosque',
    landmarkBn: 'চট্টগ্রাম সমুদ্রবন্দর ও আন্দরকিল্লা শাহী মসজিদ',
    eraEn: '17th C. Mughal – Modern Maritime Hub',
    eraBn: 'সপ্তদশ শতকের মুঘল – আধুনিক বন্দর',
    descEn: 'Coastal bay harbor on the Karnaphuli River framed by the Chittagong Hill Tracts, gantry cranes, and eleven districts of Mughal mosques, Buddhist viharas, and maritime heritage.',
    descBn: 'কর্ণফুলী নদীর মোহনায় অবস্থিত দেশের প্রধান সমুদ্রবন্দর ও পার্বত্য চট্টগ্রামের ১১টি জেলার মুঘল মসজিদ, বৌদ্ধ বিহার ও সামুদ্রিক ঐতিহ্য।'
  },
  {
    slug: 'barishal',
    order: 2,
    lat: 22.7010,
    lon: 90.3535,
    districts: 6,
    nameEn: 'Barishal',
    nameBn: 'বরিশাল',
    subEn: 'Riverine Delta & Paddle Steamers',
    subBn: 'নদীবিধৌত ব-দ্বীপ ও স্টিমার ঐতিহ্য',
    landmarkEn: 'Historic Rocket Paddle Steamer & Oxford Mission Church',
    landmarkBn: 'ঐতিহাসিক রকেট স্টিমার ও অক্সফোর্ড মিশন গির্জা',
    eraEn: '1903 Brick Basilica & Colonial Riverway',
    eraBn: '১৯০৩ সালের ইটের স্থাপত্য ও নৌপথ',
    descEn: 'Braided Bengal delta waterways navigated by iconic twin-funnel Rocket paddle steamers, flanked by six districts of zamindar estates and brick colonial sanctuaries.',
    descBn: 'কীর্তনখোলা ও অসংখ্য শাখানদীতে ঘেরা বরিশাল বিভাগ, ঐতিহাসিক রকেট স্টিমার এবং ছয় জেলার জমিদারবাড়ি ও প্রাচীন মসজিদ।'
  },
  {
    slug: 'khulna',
    order: 3,
    lat: 22.4500,
    lon: 89.4800,
    districts: 10,
    nameEn: 'Khulna',
    nameBn: 'খুলনা',
    subEn: 'Sundarbans Mangrove Biosphere',
    subBn: 'সুন্দরবন ম্যানগ্রোভ ও ষাটগম্বুজ ঐতিহ্য',
    landmarkEn: 'Sundarbans Ecosystem, Rupsha Bridge & Sixty Dome Mosque',
    landmarkBn: 'সুন্দরবন ম্যানগ্রোভ, রূপসা সেতু ও ষাটগম্বুজ মসজিদ',
    eraEn: 'UNESCO World Heritage & 15th C. Sultanate',
    eraBn: 'ইউনেস্কো বিশ্ব ঐতিহ্য ও পঞ্চদশ শতকের সুলতানি',
    descEn: 'Tidal brackish creeks of the Sundarbans Sundri-Goran mangrove forest with arching prop roots, Rupsha River crossings, and Bagerhat\'s 15th-century Sultanate architecture.',
    descBn: 'সুন্দরবনের জোয়ার-ভাটার খাল, শ্বাসমূলীয় ম্যানগ্রোভ অরণ্য, রূপসা সেতু এবং বাগেরহাটের পঞ্চদশ শতাব্দীর ষাটগম্বুজ মসজিদ ও দশ জেলার ঐতিহ্য।'
  },
  {
    slug: 'rajshahi',
    order: 4,
    lat: 24.3745,
    lon: 88.6042,
    districts: 8,
    nameEn: 'Rajshahi',
    nameBn: 'রাজশাহী',
    subEn: 'Barind Terracotta & Rajbari',
    subBn: 'বরেন্দ্র টেরাকোটা ও রাজবাড়ি',
    landmarkEn: 'Puthia Rajbari & Somapura Mahavihara (Paharpur)',
    landmarkBn: 'পুঠিয়া রাজবাড়ি ও সোমপুর মহাবিহার (পাহাড়পুর)',
    eraEn: '8th C. Pala – 19th C. Indo-European',
    eraBn: 'অষ্টম শতকের পাল – উনবিংশ শতকের স্থাপত্য',
    descEn: 'Ancient Barind plateau home to Paharpur\'s 8th-century Buddhist Mahavihara, Mahasthangarh citadel, Choto Sona Mosque, and Puthia\'s terracotta-carved temple ponds.',
    descBn: 'প্রাচীন বরেন্দ্রভূমির পাহাড়পুর বৌদ্ধ বিহার, মহাস্থানগড়, ছোট সোনা মসজিদ এবং শিবসাগর দিঘির তীরে পুঠিয়া রাজবাড়ি।'
  },
  {
    slug: 'rangpur',
    order: 5,
    lat: 25.7439,
    lon: 89.2752,
    districts: 8,
    nameEn: 'Rangpur',
    nameBn: 'রংপুর',
    subEn: 'Northern Palaces & Terracotta',
    subBn: 'উত্তরাঞ্চলের প্রাসাদ ও টেরাকোটা',
    landmarkEn: 'Tajhat Palace & Kantajew Navaratna Temple',
    landmarkBn: 'তাজহাট জমিদারবাড়ি ও কান্তজিউ মন্দির',
    eraEn: '18th C. Terracotta – Early 20th C. Palace',
    eraBn: 'অষ্টাদশ শতকের টেরাকোটা – বিংশ শতকের প্রাসাদ',
    descEn: 'Gilded-dome Indo-Saracenic majesty of Tajhat Palace, Dinajpur\'s intricately sculpted Kantajew Temple, and eight northern districts along the Teesta and Brahmaputra.',
    descBn: 'গম্বুজশোভিত তাজহাট রাজপ্রাসাদ, দিনাজপুরের অনন্য টেরাকোটা কান্তজিউ মন্দির ও তিস্তা অববাহিকার আট জেলার স্থাপত্য।'
  },
  {
    slug: 'mymensingh',
    order: 6,
    lat: 24.7471,
    lon: 90.4203,
    districts: 4,
    nameEn: 'Mymensingh',
    nameBn: 'ময়মনসিংহ',
    subEn: 'Brahmaputra Estates & Garo Hills',
    subBn: 'ব্রহ্মপুত্র তীর ও গারো পাহাড়',
    landmarkEn: 'Shashi Lodge & Alexandra Castle',
    landmarkBn: 'শশী লজ ও আলেকজান্ডার ক্যাসেল',
    eraEn: '19th–Early 20th C. Zamindari Heritage',
    eraBn: 'উনবিংশ–বিংশ শতকের জমিদারি ঐতিহ্য',
    descEn: 'Classical colonial porticoes and formal marble-fountain gardens of Shashi Lodge beside the Old Brahmaputra, stretching toward Netrokona\'s Susang Durgapur ceramic hills.',
    descBn: 'পুরাতন ব্রহ্মপুত্র নদের তীরে শশী লজ, আলেকজান্ডার ক্যাসেল এবং নেত্রকোনার বিরিশিরি ও চার জেলার সাংস্কৃতিক ঐতিহ্য।'
  },
  {
    slug: 'sylhet',
    order: 7,
    lat: 24.8949,
    lon: 91.8687,
    districts: 4,
    nameEn: 'Sylhet',
    nameBn: 'সিলেট',
    subEn: 'Tea Terraces, Haors & Surma',
    subBn: 'চা বাগান, হাওর ও সুরমা নদী',
    landmarkEn: 'Keane Bridge, Ali Amjad\'s Clock Tower & Tea Hills',
    landmarkBn: 'কীন ব্রিজ, আলী আমজাদের ঘড়ি ও চা বাগান',
    eraEn: '1874 Clock Tower & 1936 Steel Arch Truss',
    eraBn: '১৮৭৪ সালের ঘড়িঘর ও ১৯৩৬ সালের লোহার সেতু',
    descEn: 'Misty emerald tea-garden terraces and deep haor wetlands meeting the crimson parabolic steel arch of Keane Bridge and Ali Amjad\'s Clock Tower on the Surma.',
    descBn: 'সবুজ চা বাগানের ঢাল, বিস্তীর্ণ হাওরাঞ্চল এবং সুরমা নদীর তীরে ঐতিহাসিক কীন ব্রিজ ও আলী আমজাদের ঘড়িঘর।'
  },
  {
    slug: 'dhaka',
    order: 8,
    lat: 23.8103,
    lon: 90.4125,
    districts: 13,
    isCapital: true,
    nameEn: 'Dhaka',
    nameBn: 'ঢাকা',
    subEn: 'The Capital · Flagship Finale',
    subBn: 'রাজধানী · প্রধান স্থাপত্য',
    landmarkEn: 'Jatiya Sangsad Bhaban, Lalbagh Fort & Panam Nagar',
    landmarkBn: 'জাতীয় সংসদ ভবন, লালবাগ কেল্লা ও পানাম নগর',
    eraEn: '17th C. Mughal – Louis I. Kahn Modernist (1982)',
    eraBn: 'সপ্তদশ শতকের মুঘল – লুই কানের আধুনিক স্থাপত্য',
    descEn: 'Louis Kahn\'s monumental board-formed concrete and travertine marble National Parliament House rising from Crescent Lake beneath the waving national flag, crowned by 13 historic districts.',
    descBn: 'ক্রিসেন্ট লেকের জলে প্রতিফলিত লুই আই কানের অমর সৃষ্টি জাতীয় সংসদ ভবন, লালবাগ কেল্লা, পানাম নগর ও ১৩ জেলার গৌরবময় স্থাপত্য।'
  }
];

const LON_0 = 90.35;
const LAT_0 = 23.75;
const COS_LAT = Math.cos((LAT_0 * Math.PI) / 180);
const WORLD_SCALE = 3.2;

function toWorld(lon, lat) {
  return [
    (lon - LON_0) * COS_LAT * WORLD_SCALE,
    -(lat - LAT_0) * WORLD_SCALE
  ];
}

function initPhenomenaPreview() {
  const stage = document.getElementById('phenomenaStage');
  if (!stage) return;

  const canvas = document.getElementById('phCanvas');
  const divButtons = Array.from(document.querySelectorAll('[data-ph-div]'));
  const langBtn = document.getElementById('phLangBtn');
  const modeBtn = document.getElementById('phModeBtn');
  const playBtn = document.getElementById('phPlayBtn');
  const resetBtn = document.getElementById('phResetBtn');

  const ui = {
    kicker: document.getElementById('phKicker'),
    hudEyebrow: document.getElementById('phHudEyebrow'),
    hudTitle: document.getElementById('phHudTitle'),
    hudBn: document.getElementById('phHudBn'),
    hudSub: document.getElementById('phHudSub'),
    dosTitle: document.getElementById('phDosTitle'),
    dosBn: document.getElementById('phDosBn'),
    dosEra: document.getElementById('phDosEra'),
    dosLandmark: document.getElementById('phDosLandmark'),
    dosDesc: document.getElementById('phDosDesc'),
    dosCount: document.getElementById('phDosCount')
  };

  const mqMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = mqMotion.matches;
  let lang = 'en';
  let mode = 'tour'; // 'tour' | 'orbit'
  let playing = !reducedMotion;
  let activeIndex = -1; // -1 = Bangladesh country overview
  let tourTimer = 0;

  function updateDossier() {
    const div = activeIndex >= 0 ? DIVISIONS[activeIndex] : null;
    const isBn = lang === 'bn';
    const toBn = v => String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

    if (langBtn) {
      langBtn.textContent = isBn ? 'EN / বাংলা' : 'বাংলা / EN';
      langBtn.setAttribute('aria-pressed', String(isBn));
    }
    if (modeBtn) {
      modeBtn.textContent = mode === 'tour'
        ? (isBn ? 'ভ্রমণ মোড' : 'Tour Mode')
        : (isBn ? 'অরবিট মোড' : 'Orbit Mode');
      modeBtn.setAttribute('aria-pressed', String(mode === 'tour'));
    }
    if (playBtn) {
      playBtn.setAttribute('aria-pressed', String(!playing));
      playBtn.setAttribute('aria-label', playing ? (isBn ? 'অ্যানিমেশন বিরতি' : 'Pause animation') : (isBn ? 'অ্যানিমেশন চালান' : 'Resume animation'));
      playBtn.textContent = playing ? (isBn ? 'বিরতি' : 'Pause') : (isBn ? 'চালান' : 'Play');
    }
    if (resetBtn) {
      resetBtn.textContent = isBn ? 'রিসেট' : 'Reset';
    }

    divButtons.forEach((btn, idx) => {
      const targetIdx = btn.dataset.phDiv === 'overview' ? -1 : DIVISIONS.findIndex(d => d.slug === btn.dataset.phDiv);
      const isActive = targetIdx === activeIndex;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
      const d = targetIdx >= 0 ? DIVISIONS[targetIdx] : null;
      if (d) {
        const lbl = btn.querySelector('.ph-chip-lbl');
        if (lbl) lbl.textContent = isBn ? d.nameBn : d.nameEn;
      } else {
        const lbl = btn.querySelector('.ph-chip-lbl');
        if (lbl) lbl.textContent = isBn ? 'সমগ্র বাংলাদেশ' : 'All Bangladesh';
      }
    });

    if (!div) {
      if (ui.kicker) ui.kicker.textContent = isBn ? '৮ বিভাগ · ৬৪ জেলা · ৩ডি মানচিত্র' : '8 Divisions · 64 Districts · 3D Atlas';
      if (ui.hudEyebrow) ui.hudEyebrow.textContent = 'PHENOMENA · THE LIVING ATLAS';
      if (ui.hudTitle) ui.hudTitle.textContent = 'BANGLADESH';
      if (ui.hudBn) ui.hudBn.textContent = 'বাংলাদেশ — নদী, ঐতিহ্য ও সৌন্দর্যের দেশ';
      if (ui.hudSub) ui.hudSub.textContent = isBn ? 'পিন বা বিভাগে ক্লিক করে উড়ে যান' : 'Select any division below or drag to orbit in 3D';
      if (ui.dosTitle) ui.dosTitle.textContent = isBn ? 'বাংলাদেশ জাতীয় মানচিত্র' : 'Bangladesh National Overview';
      if (ui.dosBn) ui.dosBn.textContent = isBn ? 'Bangladesh · 8 Divisions' : 'বাংলাদেশ · ৮টি বিভাগ';
      if (ui.dosEra) ui.dosEra.textContent = isBn ? '৬৪ জেলায় ঐতিহাসিক স্থাপত্য ও নদী ব্যবস্থা' : '64 Districts · Verified GIS & River Delta';
      if (ui.dosLandmark) ui.dosLandmark.textContent = isBn ? 'চট্টগ্রাম থেকে ঢাকা — ৮টি ত্রিমাত্রিক দৃশ্যপট' : 'Chattogram → Barishal → Khulna → Rajshahi → Rangpur → Mymensingh → Sylhet → Dhaka';
      if (ui.dosDesc) ui.dosDesc.textContent = isBn
        ? 'ভৌগোলিক মানচিত্র, প্রধান নদীনালা, সুন্দরবন ম্যানগ্রোভ এবং ৬৪ জেলার ঐতিহাসিক স্থাপত্যের সমন্বয়ে গঠিত দ্বিভাষিক ৩ডি অ্যাটলাস প্রদর্শনী।'
        : 'Real divisional boundaries and river ribbons extruded above a brushed-gold gear pedestal. Click any of the eight divisions to fly directly to its landmark diorama.';
      if (ui.dosCount) ui.dosCount.textContent = isBn ? '৬৪ জেলা' : '64 Districts';
      return;
    }

    if (ui.kicker) ui.kicker.textContent = (isBn ? div.nameBn : div.nameEn) + (div.isCapital ? (isBn ? ' · রাজধানী' : ' · The Capital') : '');
    if (ui.hudEyebrow) ui.hudEyebrow.textContent = isBn ? ('বিভাগ ০' + toBn(div.order) + ' / ০৮') : ('DIVISION 0' + div.order + ' / 08');
    if (ui.hudTitle) ui.hudTitle.textContent = div.nameEn.toUpperCase();
    if (ui.hudBn) ui.hudBn.textContent = div.nameBn;
    if (ui.hudSub) ui.hudSub.textContent = isBn ? div.subBn : div.subEn;
    if (ui.dosTitle) ui.dosTitle.textContent = isBn ? div.nameBn : div.nameEn;
    if (ui.dosBn) ui.dosBn.textContent = isBn ? div.nameEn : div.nameBn;
    if (ui.dosEra) ui.dosEra.textContent = isBn ? div.eraBn : div.eraEn;
    if (ui.dosLandmark) ui.dosLandmark.textContent = isBn ? div.landmarkBn : div.landmarkEn;
    if (ui.dosDesc) ui.dosDesc.textContent = isBn ? div.descBn : div.descEn;
    if (ui.dosCount) ui.dosCount.textContent = (isBn ? toBn(div.districts) + ' টি জেলা' : div.districts + ' Districts');
  }

  // Test WebGL support safely before mounting Three.js (no console errors if unavailable)
  let hasWebGL = false;
  try {
    const testCv = document.createElement('canvas');
    hasWebGL = Boolean(testCv.getContext('webgl2') || testCv.getContext('webgl'));
  } catch {
    hasWebGL = false;
  }

  if (!hasWebGL) {
    render2DFallback();
    return;
  }

  // ================= THREE.JS 3D ATLAS SCENE =================
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    render2DFallback();
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#071711');
  scene.fog = new THREE.FogExp2('#071711', 0.022);

  const camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.1, 140);
  const camTarget = new THREE.Vector3(0, 0.2, 0.2);
  const desiredTarget = new THREE.Vector3(0, 0.2, 0.2);

  let orbitAzimuth = 0.22;
  let orbitPolar = 0.78;
  let orbitRadius = 21.5;
  let desiredAzimuth = 0.22;
  let desiredPolar = 0.78;
  let desiredRadius = 21.5;

  // Golden-hour documentary lighting
  const hemi = new THREE.HemisphereLight('#d6efe4', '#08150f', 1.15);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#ffe4b3', 2.6);
  sun.position.set(11, 18, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 48;
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 14;
  sun.shadow.camera.bottom = -14;
  scene.add(sun);

  const rimLight = new THREE.DirectionalLight('#3ec7b8', 1.25);
  rimLight.position.set(-14, 9, -12);
  scene.add(rimLight);

  const goldGlow = new THREE.PointLight('#E5C783', 2.2, 26, 1.5);
  goldGlow.position.set(0, 6.5, 0);
  scene.add(goldGlow);

  // Custom GLSL animated teal water plane (#176E68)
  const waterUniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color('#092724') },
    uTeal: { value: new THREE.Color('#176E68') },
    uHighlight: { value: new THREE.Color('#53c6ba') }
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uTeal;
      uniform vec3 uHighlight;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0; float a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.04; a *= 0.5; }
        return v;
      }
      void main() {
        vec2 p = vWorldPos.xz * 0.28;
        float w1 = fbm(p + vec2(uTime * 0.14, uTime * 0.09));
        float w2 = fbm(p * 1.7 - vec2(uTime * 0.11, -uTime * 0.13));
        float ripple = smoothstep(0.42, 0.85, w1 * 0.6 + w2 * 0.4);
        float dist = length(vWorldPos.xz);
        float radialFade = 1.0 - smoothstep(10.0, 38.0, dist);
        vec3 col = mix(uDeep, uTeal, ripple * 0.85 * radialFade);
        float spec = pow(max(0.0, w1 * w2 * 2.1), 4.0) * radialFade;
        col += uHighlight * spec * 0.45;
        col = mix(vec3(0.027, 0.09, 0.067), col, radialFade);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(88, 88), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = -0.34;
  scene.add(waterPlane);

  // Rotating golden interlocking gear pedestal beneath the atlas
  const gearGroup = new THREE.Group();
  gearGroup.position.y = -0.28;
  scene.add(gearGroup);

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#C5A15A',
    metalness: 0.86,
    roughness: 0.28
  });
  const darkGoldMat = new THREE.MeshStandardMaterial({
    color: '#6C664E',
    metalness: 0.72,
    roughness: 0.42
  });

  function buildGear(radius, teeth, thickness, mat) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 48), mat);
    ring.receiveShadow = true;
    g.add(ring);
    const toothGeo = new THREE.BoxGeometry(0.45, thickness * 0.9, 0.7);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const t = new THREE.Mesh(toothGeo, mat);
      t.position.set(Math.cos(a) * (radius + 0.22), 0, Math.sin(a) * (radius + 0.22));
      t.rotation.y = -a;
      g.add(t);
    }
    return g;
  }

  const mainGear = buildGear(10.8, 36, 0.14, darkGoldMat);
  gearGroup.add(mainGear);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.055, 12, 96), goldMat);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.09;
  gearGroup.add(innerRing);

  const subGear1 = buildGear(2.8, 16, 0.12, goldMat);
  subGear1.position.set(-11.4, -0.04, 4.8);
  gearGroup.add(subGear1);

  const subGear2 = buildGear(2.2, 14, 0.12, goldMat);
  subGear2.position.set(11.0, -0.04, -4.6);
  gearGroup.add(subGear2);

  // Extruded 8-division Bangladesh landmass from verified GIS coordinates
  const mapGroup = new THREE.Group();
  scene.add(mapGroup);

  const divisionMeshes = new Map();
  const divisionMaterials = new Map();

  GIS_DATA.divs.forEach(div => {
    const isSylhetOrCtg = div.slug === 'chattogram' || div.slug === 'sylhet';
    const depth = isSylhetOrCtg ? 0.44 : 0.30;
    const mat = new THREE.MeshStandardMaterial({
      color: '#102B21',
      emissive: '#071711',
      emissiveIntensity: 0.35,
      metalness: 0.18,
      roughness: 0.68
    });
    divisionMaterials.set(div.slug, mat);
    const meshes = [];

    div.polys.forEach(ring => {
      if (ring.length < 3) return;
      const shape = new THREE.Shape();
      ring.forEach((pt, idx) => {
        const [wx, wz] = toWorld(pt[0], pt[1]);
        // ExtrudeGeometry extrudes +Z before rotating -PI/2 around X, so shape Y = -wz
        if (idx === 0) shape.moveTo(wx, -wz);
        else shape.lineTo(wx, -wz);
      });
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.03,
        bevelSegments: 2
      });
      geo.rotateX(-Math.PI / 2);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.divisionSlug = div.slug;
      mapGroup.add(mesh);
      meshes.push(mesh);

      // Metallic gold border trace along top edge
      const borderPts = ring.map(pt => {
        const [wx, wz] = toWorld(pt[0], pt[1]);
        return new THREE.Vector3(wx, depth + 0.045, wz);
      });
      const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
      const borderLine = new THREE.Line(
        borderGeo,
        new THREE.LineBasicMaterial({ color: '#C5A15A', transparent: true, opacity: 0.85 })
      );
      mapGroup.add(borderLine);
    });

    divisionMeshes.set(div.slug, meshes);
  });

  // River network ribbons (#176E68 / #48C9BC)
  const riverMat = new THREE.LineBasicMaterial({ color: '#39BEB2', transparent: true, opacity: 0.85 });
  GIS_DATA.rivs.forEach(riv => {
    riv.lines.forEach(line => {
      const pts = line.map(pt => {
        const [wx, wz] = toWorld(pt[0], pt[1]);
        return new THREE.Vector3(wx, 0.36, wz);
      });
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      mapGroup.add(new THREE.Line(geo, riverMat));
    });
  });

  // 8 Divisional Diorama Miniatures & Interactive Pins
  const pinGroup = new THREE.Group();
  scene.add(pinGroup);
  const clickablePins = [];
  let dhakaFlagMesh = null;
  let paddleWheel1 = null;
  let paddleWheel2 = null;

  const whiteStoneMat = new THREE.MeshStandardMaterial({ color: '#EADCC2', roughness: 0.55, metalness: 0.08 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#CFC8B8', roughness: 0.65, metalness: 0.06 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: '#A64B2A', roughness: 0.6, metalness: 0.1 });
  const mangroveMat = new THREE.MeshStandardMaterial({ color: '#1E5B3F', roughness: 0.72, metalness: 0.05 });
  const redSteelMat = new THREE.MeshStandardMaterial({ color: '#A4302C', roughness: 0.42, metalness: 0.45 });

  DIVISIONS.forEach((div, idx) => {
    const [wx, wz] = toWorld(div.lon, div.lat);
    const baseH = (div.slug === 'chattogram' || div.slug === 'sylhet') ? 0.48 : 0.34;
    const grp = new THREE.Group();
    grp.position.set(wx, baseH, wz);

    // Pedestal disc
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.06, 24), goldMat);
    disc.receiveShadow = true;
    grp.add(disc);

    // Stylized landmark silhouette per division
    if (div.slug === 'dhaka') {
      // Jatiya Sangsad Bhaban octagonal parliament + waving national flag
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.52, 8), concreteMat);
      body.position.y = 0.28;
      body.castShadow = true;
      grp.add(body);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.68, 8), whiteStoneMat);
      inner.position.y = 0.34;
      grp.add(inner);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.35, 8), goldMat);
      pole.position.set(0.55, 0.68, 0.25);
      grp.add(pole);

      const flagGeo = new THREE.PlaneGeometry(0.56, 0.34, 12, 4);
      const flagTexCanvas = document.createElement('canvas');
      flagTexCanvas.width = 128;
      flagTexCanvas.height = 80;
      const fctx = flagTexCanvas.getContext('2d');
      fctx.fillStyle = '#006A4E';
      fctx.fillRect(0, 0, 128, 80);
      fctx.fillStyle = '#F42A41';
      fctx.beginPath();
      fctx.arc(58, 40, 22, 0, Math.PI * 2);
      fctx.fill();
      const flagTex = new THREE.CanvasTexture(flagTexCanvas);
      const flagMat = new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.6 });
      dhakaFlagMesh = new THREE.Mesh(flagGeo, flagMat);
      dhakaFlagMesh.position.set(0.83, 1.18, 0.25);
      grp.add(dhakaFlagMesh);
    } else if (div.slug === 'khulna') {
      // Sundarbans layered mangroves + Rupsha arch
      for (let t = 0; t < 5; t++) {
        const a = (t / 5) * Math.PI * 2;
        const tree = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 7), mangroveMat);
        tree.position.set(Math.cos(a) * 0.22, 0.22, Math.sin(a) * 0.22);
        tree.castShadow = true;
        grp.add(tree);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.14), concreteMat);
      bridge.position.set(0, 0.16, 0.28);
      grp.add(bridge);
    } else if (div.slug === 'rangpur') {
      // Tajhat Palace central dome + wings
      const wings = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.24), whiteStoneMat);
      wings.position.y = 0.14;
      grp.add(wings);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
      dome.position.y = 0.28;
      grp.add(dome);
    } else if (div.slug === 'rajshahi') {
      // Puthia Rajbari terracotta colonnade
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.3), terracottaMat);
      base.position.y = 0.15;
      grp.add(base);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.2), whiteStoneMat);
      top.position.y = 0.32;
      grp.add(top);
    } else if (div.slug === 'sylhet') {
      // Keane Bridge crimson arch + tea hills
      const hill = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.28, 12), mangroveMat);
      hill.position.set(-0.14, 0.16, -0.1);
      grp.add(hill);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 20, Math.PI), redSteelMat);
      arch.position.set(0.1, 0.08, 0.18);
      grp.add(arch);
    } else if (div.slug === 'barishal') {
      // Rocket paddle steamer
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.24), whiteStoneMat);
      hull.position.y = 0.11;
      grp.add(hull);
      paddleWheel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 10), redSteelMat);
      paddleWheel1.rotation.x = Math.PI / 2;
      paddleWheel1.position.set(0, 0.12, 0.15);
      grp.add(paddleWheel1);
      paddleWheel2 = paddleWheel1.clone();
      paddleWheel2.position.z = -0.15;
      grp.add(paddleWheel2);
    } else if (div.slug === 'chattogram') {
      // Maritime gantry crane
      const gantry = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.12), goldMat);
      gantry.position.set(-0.1, 0.25, 0);
      grp.add(gantry);
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.08), terracottaMat);
      boom.position.set(0.08, 0.42, 0);
      grp.add(boom);
    } else {
      // Mymensingh Shashi Lodge pavilion
      const pavilion = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.34), whiteStoneMat);
      pavilion.position.y = 0.15;
      grp.add(pavilion);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.16, 4), terracottaMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 0.35;
      grp.add(roof);
    }

    // Floating interactive beacon orb above each division
    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(div.isCapital ? 0.18 : 0.13, 1),
      new THREE.MeshStandardMaterial({
        color: '#E5C783',
        emissive: '#C5A15A',
        emissiveIntensity: 0.75,
        metalness: 0.8,
        roughness: 0.2
      })
    );
    beacon.position.y = div.isCapital ? 1.65 : 0.86;
    beacon.userData.baseY = beacon.position.y;
    beacon.userData.divisionIndex = idx;
    grp.add(beacon);
    clickablePins.push(beacon);

    // Invisible generous hit sphere for easy clicking
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 0.5;
    hit.userData.divisionIndex = idx;
    grp.add(hit);
    clickablePins.push(hit);

    pinGroup.add(grp);
  });

  // Subtle floating dust motes for atmosphere
  const moteCount = 160;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const r = 3 + Math.random() * 14;
    const a = Math.random() * Math.PI * 2;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = 0.3 + Math.random() * 6.5;
    motePos[i * 3 + 2] = Math.sin(a) * r;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({ color: '#E5C783', size: 0.08, transparent: true, opacity: 0.48 });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  function focusDivision(idx, fromUser = false) {
    activeIndex = idx;
    if (fromUser && mode === 'tour') {
      mode = 'orbit';
    }
    if (idx < 0) {
      desiredTarget.set(0, 0.2, 0.2);
      desiredAzimuth = 0.22;
      desiredPolar = 0.78;
      desiredRadius = 21.5;
    } else {
      const div = DIVISIONS[idx];
      const [wx, wz] = toWorld(div.lon, div.lat);
      desiredTarget.set(wx, 0.45, wz);
      desiredAzimuth = 0.35 + idx * 0.24;
      desiredPolar = 0.64;
      desiredRadius = div.isCapital ? 6.4 : 7.2;
    }

    if (reducedMotion) {
      camTarget.copy(desiredTarget);
      orbitAzimuth = desiredAzimuth;
      orbitPolar = desiredPolar;
      orbitRadius = desiredRadius;
    }

    // Highlight active division landmass
    DIVISIONS.forEach((d, i) => {
      const mat = divisionMaterials.get(d.slug);
      if (!mat) return;
      const isSelected = i === idx;
      mat.color.set(isSelected ? '#1B4B39' : '#102B21');
      mat.emissive.set(isSelected ? '#1C4E3C' : '#071711');
      mat.emissiveIntensity = isSelected ? 0.75 : 0.3;
    });

    updateDossier();
  }

  // Pointer orbit & raycast pin picking
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let dragging = false;
  let moved = false;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener('pointerdown', e => {
    dragging = true;
    moved = false;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.hypot(dx, dy) > 3) moved = true;
    lastX = e.clientX;
    lastY = e.clientY;
    if (moved) {
      if (mode === 'tour') { mode = 'orbit'; updateDossier(); }
      desiredAzimuth -= dx * 0.0065;
      desiredPolar = Math.max(0.28, Math.min(1.32, desiredPolar - dy * 0.0055));
    }
  });

  canvas.addEventListener('pointerup', e => {
    if (!dragging) return;
    dragging = false;
    if (!moved) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickablePins, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.divisionIndex;
        if (typeof idx === 'number') focusDivision(idx, true);
      }
    }
  });

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (mode === 'tour') { mode = 'orbit'; updateDossier(); }
    desiredRadius = Math.max(4.5, Math.min(28, desiredRadius + e.deltaY * 0.012));
  }, { passive: false });

  // Controls wiring
  divButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = btn.dataset.phDiv === 'overview' ? -1 : DIVISIONS.findIndex(d => d.slug === btn.dataset.phDiv);
      focusDivision(idx, true);
    });
  });

  if (langBtn) {
    langBtn.addEventListener('click', () => {
      lang = lang === 'en' ? 'bn' : 'en';
      updateDossier();
    });
  }

  if (modeBtn) {
    modeBtn.addEventListener('click', () => {
      mode = mode === 'tour' ? 'orbit' : 'tour';
      if (mode === 'tour') {
        playing = !reducedMotion;
        tourTimer = 0;
        focusDivision(activeIndex < 0 ? 0 : activeIndex, false);
      }
      updateDossier();
    });
  }

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      playing = !playing;
      updateDossier();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      mode = 'orbit';
      focusDivision(-1, false);
    });
  }

  function resize() {
    const w = stage.clientWidth || 960;
    const h = stage.clientHeight || 540;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);

  // Pause rendering when offscreen or tab hidden
  let visible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = Boolean(entry && entry.isIntersecting);
    }, { threshold: 0.02 }).observe(stage);
  }

  if (mqMotion.addEventListener) {
    mqMotion.addEventListener('change', e => {
      reducedMotion = e.matches;
      if (reducedMotion) playing = false;
      updateDossier();
    });
  }

  focusDivision(-1, false);

  let raf = 0;
  let prevTime = performance.now();
  let simTime = 0;

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;

    if (!visible || document.visibilityState === 'hidden') return;

    if (playing && !reducedMotion) {
      simTime += dt;
      waterUniforms.uTime.value = simTime;
      mainGear.rotation.y += dt * 0.06;
      subGear1.rotation.y -= dt * 0.19;
      subGear2.rotation.y -= dt * 0.24;
      motes.rotation.y += dt * 0.025;

      if (paddleWheel1 && paddleWheel2) {
        paddleWheel1.rotation.z += dt * 2.2;
        paddleWheel2.rotation.z += dt * 2.2;
      }

      if (dhakaFlagMesh) {
        const pos = dhakaFlagMesh.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i) + 0.28;
          pos.setZ(i, Math.sin(x * 8 - simTime * 5.2) * 0.032 * (x / 0.56));
        }
        pos.needsUpdate = true;
      }

      clickablePins.forEach((p, idx) => {
        if (p.geometry.type === 'OctahedronGeometry') {
          p.rotation.y += dt * 1.1;
          p.position.y = (p.userData.baseY || 0.86) + Math.sin(simTime * 2.2 + idx) * 0.06;
        }
      });

      if (mode === 'tour' && !dragging) {
        desiredAzimuth += dt * 0.11;
        tourTimer += dt;
        if (tourTimer > 4.2) {
          tourTimer = 0;
          const next = activeIndex >= DIVISIONS.length - 1 ? -1 : activeIndex + 1;
          focusDivision(next, false);
        }
      }
    }

    const lerpRate = reducedMotion ? 1 : Math.min(1, dt * 4.5);
    camTarget.lerp(desiredTarget, lerpRate);
    orbitAzimuth += (desiredAzimuth - orbitAzimuth) * lerpRate;
    orbitPolar += (desiredPolar - orbitPolar) * lerpRate;
    orbitRadius += (desiredRadius - orbitRadius) * lerpRate;

    camera.position.set(
      camTarget.x + orbitRadius * Math.sin(orbitPolar) * Math.sin(orbitAzimuth),
      camTarget.y + orbitRadius * Math.cos(orbitPolar),
      camTarget.z + orbitRadius * Math.sin(orbitPolar) * Math.cos(orbitAzimuth)
    );
    camera.lookAt(camTarget);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(tick);

  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    render2DFallback();
  });

  addEventListener('pagehide', () => {
    cancelAnimationFrame(raf);
    renderer.dispose();
  }, { once: true });

  // ================= 2D CANVAS FALLBACK =================
  function render2DFallback() {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function draw2D() {
      const w = stage.clientWidth || 960;
      const h = stage.clientHeight || 540;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
      grad.addColorStop(0, '#102B21');
      grad.addColorStop(1, '#071711');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const scale = Math.min(w, h) * 0.042;
      const cx = w * 0.5;
      const cy = h * 0.5;

      GIS_DATA.divs.forEach(div => {
        const isSel = activeIndex >= 0 && DIVISIONS[activeIndex].slug === div.slug;
        ctx.fillStyle = isSel ? '#1B4B39' : '#102B21';
        ctx.strokeStyle = isSel ? '#E5C783' : '#C5A15A';
        ctx.lineWidth = isSel ? 2 : 1.1;
        div.polys.forEach(ring => {
          ctx.beginPath();
          ring.forEach((pt, idx) => {
            const [wx, wz] = toWorld(pt[0], pt[1]);
            const px = cx + wx * scale;
            const py = cy + wz * scale;
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });
      });

      ctx.strokeStyle = '#176E68';
      ctx.lineWidth = 1.6;
      GIS_DATA.rivs.forEach(r => r.lines.forEach(line => {
        ctx.beginPath();
        line.forEach((pt, idx) => {
          const [wx, wz] = toWorld(pt[0], pt[1]);
          const px = cx + wx * scale;
          const py = cy + wz * scale;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }));

      DIVISIONS.forEach((div, idx) => {
        const [wx, wz] = toWorld(div.lon, div.lat);
        const px = cx + wx * scale;
        const py = cy + wz * scale;
        ctx.beginPath();
        ctx.arc(px, py, idx === activeIndex ? 7 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = idx === activeIndex ? '#E5C783' : '#F1E6CC';
        ctx.fill();
        ctx.strokeStyle = '#071711';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    }

    divButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        activeIndex = btn.dataset.phDiv === 'overview' ? -1 : DIVISIONS.findIndex(d => d.slug === btn.dataset.phDiv);
        updateDossier();
        draw2D();
      });
    });
    if (langBtn) langBtn.addEventListener('click', () => { lang = lang === 'en' ? 'bn' : 'en'; updateDossier(); });
    if (resetBtn) resetBtn.addEventListener('click', () => { activeIndex = -1; updateDossier(); draw2D(); });
    if ('ResizeObserver' in window) new ResizeObserver(draw2D).observe(stage);
    updateDossier();
    draw2D();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPhenomenaPreview, { once: true });
} else {
  initPhenomenaPreview();
}
