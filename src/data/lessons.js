// Static definition of each lesson.

let arrStaticMasterLessons =
    [{
        name: "Ex. High-frequency ea Spelling_ long e",
        index: "2.14.1",
        voiceFile: "2.14.1 Ex. Short Vowels Minimal Sets.mp3",
        slowVoiceFile: "2.14.1 Ex. Short Vowels Minimal Sets_SLOW.mp3",
        hasHeader: true,
        slicesSlow: [
            { begin: 1.01, end: 8.86, msg: "Testing! Use 'Load Config. Files' on the left." },

            {
                begin: 9.85, end: 17.75, words: [
                    { text: 'short a', IPA: 'ə', begin: 9.85, end: 11.00 },
                    { text: 'short e', IPA: 'i', begin: 11.33, end: 12.70 },
                    { text: 'short i', IPA: 'aɪ', begin: 12.95, end: 14.20 },
                    { text: 'short o', IPA: 'oʊ', begin: 14.89, end: 16.03 },
                    { text: 'short u', IPA: 'ju', begin: 16.60, end: 17.75 }]
            },
            {
                begin: 19.60, end: 24.90, words: [
                    { text: 'pack', IPA: 'pæk', begin: 19.60, end: 20.27, offset: -0.190 },
                    { text: 'peck', IPA: 'pɛk', begin: 20.72, end: 21.32, offset: -0.190 },
                    { text: 'pick', IPA: 'pɪk', begin: 21.96, end: 22.53, offset: -0.190 },
                    { text: 'pock', IPA: 'pɑk', begin: 23.14, end: 23.76, offset: -0.190 },
                    { text: 'puck', IPA: 'pʌk', begin: 24.31, end: 24.90, offset: -0.190 }]
            },
            {
                begin: 30.64, end: 36.50, words: [
                    { text: 'gnat', IPA: 'næt', begin: 30.64, end: 31.38, offset: -0.248 },
                    { text: 'net', IPA: 'nɛt', begin: 31.92, end: 32.58, offset: -0.248 },
                    { text: 'knit', IPA: 'nɪt', begin: 33.14, end: 33.75, offset: -0.248 },
                    { text: 'not/knot', IPA: 'nɑt/nɑt', begin: 34.50, end: 35.25, offset: -0.248 },
                    { text: 'nut', IPA: 'nʌt', begin: 35.81, end: 36.50, offset: -0.248 }]
            },
            {
                begin: 42.47, end: 48.07, words: [
                    { text: 'pat', IPA: 'pæt', begin: 42.47, end: 43.18, offset: -0.18 },
                    { text: 'pet', IPA: 'pɛt', begin: 43.74, end: 44.32, offset: -0.169 },
                    { text: 'pit', IPA: 'pɪt', begin: 44.94, end: 45.47, offset: -0.169 },
                    { text: 'pot', IPA: 'pɑt', begin: 46.19, end: 46.82, offset: -0.169 },
                    { text: 'putt', IPA: 'pʌt', begin: 47.48, end: 48.07, offset: -0.169 }]
            },
            {
                begin: 54.18, end: 58.50, words: [
                    { text: 'hat', IPA: 'hæt', begin: 54.18, end: 54.80, offset: -0.162 },
                    { text: 'hit', IPA: 'hɪt', begin: 55.41, end: 55.92, offset: -0.119 },
                    { text: 'hot', IPA: 'hɑt', begin: 56.38, end: 57.19, offset: -0.421 },
                    { text: 'hut', IPA: 'hʌt', begin: 57.84, end: 58.50, offset: -0.150 }]
            },

            {
                begin: 63.20, end: 67.73, words: [
                    { text: 'stack', IPA: 'stæk', begin: 63.20, end: 64.08, offset: -0.352 },
                    { text: 'stick', IPA: 'stɪk', begin: 64.30, end: 65.25, offset: -0.545 },
                    { text: 'stock', IPA: 'stɑk', begin: 65.75, end: 66.55, offset: -0.346 },
                    { text: 'stuck', IPA: 'stʌk', begin: 67.02, end: 67.73, offset: -0.333 }]
            },

            // aca tengo dudas de si necesitan offset o no. No me queda claro que tan justo tiene que ser
            {
                begin: 73.26, end: 77.73, words: [
                    { text: 'cat', IPA: 'kæt', begin: 73.26, end: 73.91 }, //, offset: -0.14 },
                    { text: 'kit', IPA: 'kɪt', begin: 74.52, end: 75.12 }, //, offset: -0.14 },
                    { text: 'cot', IPA: 'kɑt', begin: 75.81, end: 76.49 }, //, offset: -0.14 },},
                    { text: 'cut', IPA: 'kʌt', begin: 77.05, end: 77.73 }]
            },//, offset: -0.14 },

            {
                begin: 82.68, end: 86.90, offset: -0.14, words: [
                    { text: 'lack', IPA: 'læk', begin: 82.68, end: 83.34 }, //, offset: -0.14 },
                    { text: 'lick', IPA: 'lɪk', begin: 83.83, end: 84.48 }, //, offset: -0.14 },
                    { text: 'lock', IPA: 'lɑk', begin: 85.09, end: 85.75 }, //, offset: -0.14 },
                    { text: 'luck', IPA: 'lʌk', begin: 86.18, end: 86.90 }]
            }, //, offset: -0.14 },

            {
                begin: 91.77, end: 96.18, words: [
                    { text: 'sad', IPA: 'sæd', begin: 91.77, end: 92.55, offset: -0.311 }, // posiblemente: , offset: -0.22 },
                    { text: 'said', IPA: 'sɛd', begin: 92.99, end: 93.71, offset: -0.292 },  //, offset: -0.22 },
                    { text: 'sod', IPA: 'sɑd', begin: 94.23, end: 95.01, offset: -0.281 }, //, offset: -0.22 },
                    { text: 'sud', IPA: 'sud', begin: 95.47, end: 96.18, offset: -0.279 }]
            },//, offset: -0.22 },

            {
                begin: 101.24, end: 105.51, words: [
                    { text: 'bat', IPA: 'bæt', begin: 101.24, end: 101.99 }, //, offset: -0.15 },
                    { text: 'bet', IPA: 'bɛt', begin: 102.42, end: 103.09 }, //, offset: -0.15 },
                    { text: 'bit', IPA: 'bɪt', begin: 103.61, end: 104.25 }, //, offset: -0.15 },
                    { text: 'but/butt', IPA: 'bʌt/bʌt', begin: 104.82, end: 105.51 }]
            }, //, offset: -0.15 },

            {
                begin: 110.11, end: 114.37, words: [
                    { text: 'ham', IPA: 'hæm', begin: 110.11, end: 110.76 }, //, offset: -0.16 },
                    { text: 'hem', IPA: 'hɛm', begin: 111.23, end: 111.91 }, //, offset: -0.23 },
                    { text: 'him', IPA: 'hɪm', begin: 112.57, end: 113.17 }, //
                    { text: 'hum', IPA: 'hʌm', begin: 113.71, end: 114.37 }]
            },//, offset: -0.15 },

            {
                begin: 118.74, end: 122.79, words: [
                    { text: 'bad', IPA: 'bʌd', begin: 118.74, end: 119.36 }, //, offset: -0.15 },
                    { text: 'bed', IPA: 'bɛd', begin: 119.79, end: 120.51 }, //, offset: -0.15 },
                    { text: 'bid', IPA: 'bɪd', begin: 121.00, end: 121.63 }, //, offset: -0.15 },
                    { text: 'bud', IPA: 'bʌd', begin: 122.15, end: 122.79 }]
            }, //, offset: -0.15 },

            {
                begin: 127.35, end: 131.58, words: [
                    { text: 'track', IPA: 'træk', begin: 127.35, end: 127.97 }, //, offset: -0.15 },
                    { text: 'trek', IPA: 'trɛk', begin: 128.50, end: 129.12 }, //
                    { text: 'trick', IPA: 'trɪk', begin: 129.68, end: 130.23 }, //
                    { text: 'truck', IPA: 'trʌk', begin: 130.95, end: 131.58 }]
            }, //

            {
                begin: 136.27, end: 140.35, words: [
                    { text: 'tan', IPA: 'tæn', begin: 136.27, end: 136.93 }, //, offset: -0.15 },
                    { text: 'ten', IPA: 'tɛn', begin: 137.37, end: 138.08 },
                    { text: 'tin', IPA: 'tɪn', begin: 138.54, end: 139.24 },
                    { text: 'ton', IPA: 'tʌn', begin: 139.72, end: 140.35 }]
            },

            {
                begin: 145.40, end: 149.55, words: [
                    { text: 'pan', IPA: 'pæn', begin: 145.40, end: 146.06 }, //, offset: -0.15 },
                    { text: 'pen', IPA: 'pɛn', begin: 146.54, end: 147.20 }, //, offset: -0.15 },
                    { text: 'pin', IPA: 'pɪn', begin: 147.68, end: 148.39 }, //, offset: -0.20 },
                    { text: 'pun', IPA: 'pʌn', begin: 148.87, end: 149.55 }]
            },//, offset: -0.21 },

            {
                begin: 154.40, end: 158.70, words: [
                    { text: 'knack', IPA: 'næk', begin: 154.40, end: 155.07 },
                    { text: 'neck', IPA: 'nɛk', begin: 155.54, end: 156.17 },
                    { text: 'nick ', IPA: 'nɪk', begin: 156.73, end: 157.39 },
                    { text: 'knock', IPA: 'nɑk', begin: 157.92, end: 158.70 }]
            } //, offset: -0.15 },

        ],

        slicesNormal:

            [
                { begin: 0.80, end: 7.02, msg: "Testing! Use 'Load Config. Files' on the left." },
                { begin: 4.11, end: 7.02, msg: "Listen to and repeat each minimal set." },

                {
                    begin: 7.8, end: 14.06, offset: -0.125, header: true, words: [
                        { text: 'short a', IPA: 'ə', begin: 7.8, end: 8.72 },
                        { text: 'short e', IPA: 'i', begin: 8.97, end: 10.06 },
                        { text: 'short i', IPA: 'aɪ', begin: 10.26, end: 11.25 },
                        { text: 'short o', IPA: 'oʊ', begin: 11.79, end: 12.69 },
                        { text: 'short u', IPA: 'ju', begin: 13.14, end: 14.06 }]
                },
                {
                    begin: 15.52, end: 19.71, offset: -0.05, words: [ // a ojo, creo que las consontnates son 0,14 o 0,15 promedio. Proba asi con todas a ver si cierra
                        { text: 'pack', IPA: 'pæk', begin: 15.52, end: 16.05, offset: -0.14 },
                        { text: 'peck', IPA: 'pɛk', begin: 16.41, end: 17.05, offset: -0.14 },
                        { text: 'pick', IPA: 'pɪk', begin: 17.39, end: 18.01, offset: -0.14 },
                        { text: 'pock', IPA: 'pɑk', begin: 18.32, end: 18.81, offset: -0.14 },
                        { text: 'puck', IPA: 'pʌk', begin: 19.24, end: 19.71, offset: -0.14 }]
                },
                {
                    begin: 24.26, end: 28.9, offset: -0.05, words: [ // lo mismo aca pero con 0,18 o 0,19
                        { text: 'gnat', IPA: 'næt', begin: 24.26, end: 24.85, offset: -0.18 },
                        { text: 'net', IPA: 'nɛt', begin: 25.27, end: 25.80, offset: -0.18 },
                        { text: 'knit', IPA: 'nɪt', begin: 26.24, end: 26.77, offset: -0.18 },
                        { text: 'not/knot', IPA: 'nɑt/nɑt', begin: 27.31, end: 27.91, offset: -0.18 },
                        { text: 'nut', IPA: 'nʌt', begin: 28.35, end: 28.9, offset: -0.18 }], // hasta aca ya estaba hecho
                },
                { text: 'pat', IPA: 'pæt', begin: 33.63, end: 34.19, offset: -0.16 },
                { text: 'pet', IPA: 'pɛt', begin: 34.63, end: 35.09, offset: -0.15 },
                { text: 'pit', IPA: 'pɪt', begin: 35.58, end: 36.00, offset: -0.15 },
                { text: 'pot', IPA: 'pɑt', begin: 36.57, end: 37.07, offset: -0.15 },
                { text: 'putt', IPA: 'pʌt', begin: 37.59, end: 38.06, offset: -0.15 },

                { text: 'hat', IPA: 'hæt', begin: 42.89, end: 43.39, offset: -0.15 },
                { text: 'hit', IPA: 'hɪt', begin: 43.87, end: 44.28, offset: -0.15 },
                { text: 'hot', IPA: 'hɑt', begin: 44.64, end: 45.29, offset: -0.20 },
                { text: 'hut', IPA: 'hʌt', begin: 45.79, end: 46.32, offset: -0.15 },

                { text: 'stack', IPA: 'stæk', begin: 50.03, end: 50.77, offset: -0.30 },
                { text: 'stick', IPA: 'stɪk', begin: 51.04, end: 51.66, offset: -0.30 },
                { text: 'stock', IPA: 'stɑk', begin: 52.05, end: 52.69, offset: -0.30 },
                { text: 'stuck', IPA: 'stʌk', begin: 53.06, end: 53.62, offset: -0.30 },
                // aca tengo dudas de si necesitan offset o no. No me queda claro que tan justo tiene que ser
                { text: 'cat', IPA: 'kæt', begin: 58.00, end: 58.52 }, //, offset: -0.14 },
                { text: 'kit', IPA: 'kɪt', begin: 59.00, end: 59.48 }, //, offset: -0.14 },
                { text: 'cot', IPA: 'kɑt', begin: 60.02, end: 60.56 }, //, offset: -0.14 },
                { text: 'cut', IPA: 'kʌt', begin: 61.00, end: 61.54 }, //, offset: -0.14 },

                { text: 'lack', IPA: 'læk', begin: 65.45, end: 65.98 }, //, offset: -0.14 },
                { text: 'lick', IPA: 'lɪk', begin: 66.36, end: 66.89 }, //, offset: -0.14 },
                { text: 'lock', IPA: 'lɑk', begin: 67.36, end: 67.89 }, //, offset: -0.14 },
                { text: 'luck', IPA: 'lʌk', begin: 68.23, end: 68.80 }, //, offset: -0.14 },

                { text: 'sad', IPA: 'sæd', begin: 72.66, end: 73.27, offset: -0.30 }, // posiblemente: , offset: -0.22 },
                { text: 'said', IPA: 'sɛd', begin: 73.61, end: 74.19, offset: -0.30 },  //, offset: -0.22 },
                { text: 'sod', IPA: 'sɑd', begin: 74.59, end: 75.22, offset: -0.30 }, //, offset: -0.22 },
                { text: 'sud', IPA: 'sud', begin: 75.58, end: 76.15, offset: -0.30 }, //, offset: -0.22 },

                { text: 'bat', IPA: 'bæt', begin: 80.15, end: 80.75 }, //, offset: -0.15 },
                { text: 'bet', IPA: 'bɛt', begin: 81.09, end: 81.62 }, //, offset: -0.15 },
                { text: 'bit', IPA: 'bɪt', begin: 82.03, end: 82.53 }, //, offset: -0.15 },
                { text: 'but/butt', IPA: 'bʌt/bʌt', begin: 82.99, end: 83.53 }, //, offset: -0.15 },

                { text: 'ham', IPA: 'hæm', begin: 87.18, end: 87.69 }, //, offset: -0.16 },
                { text: 'hem', IPA: 'hɛm', begin: 88.06, end: 88.60 }, //, offset: -0.23 },
                { text: 'him', IPA: 'hɪm', begin: 89.12, end: 89.59 }, //
                { text: 'hum', IPA: 'hʌm', begin: 90.02, end: 90.55 }, //, offset: -0.15 },

                { text: 'bad', IPA: 'bʌd', begin: 94.00, end: 94.50 }, //, offset: -0.15 },
                { text: 'bed', IPA: 'bɛd', begin: 94.84, end: 95.47 }, //, offset: -0.15 },
                { text: 'bid', IPA: 'bɪd', begin: 95.80, end: 96.30 }, //, offset: -0.15 },
                { text: 'bud', IPA: 'bʌd', begin: 96.71, end: 97.22 }, //, offset: -0.15 },

                { text: 'track', IPA: 'træk', begin: 100.83, end: 101.32 }, //, offset: -0.15 },
                { text: 'trek', IPA: 'trɛk', begin: 101.73, end: 102.22 }, //
                { text: 'trick', IPA: 'trɪk', begin: 102.67, end: 103.10 }, //
                { text: 'truck', IPA: 'trʌk', begin: 103.67, end: 104.18 }, //

                { text: 'tan', IPA: 'tæn', begin: 107.88, end: 108.41 }, //, offset: -0.15 },
                { text: 'ten', IPA: 'tɛn', begin: 108.76, end: 109.32 },
                { text: 'tin', IPA: 'tɪn', begin: 109.68, end: 110.24 },
                { text: 'ton', IPA: 'tʌn', begin: 110.62, end: 111.12 },

                { text: 'pan', IPA: 'pæn', begin: 115.10, end: 115.64 }, //, offset: -0.15 },
                { text: 'pen', IPA: 'pɛn', begin: 116.02, end: 116.54 }, //, offset: -0.15 },
                { text: 'pin', IPA: 'pɪn', begin: 116.91, end: 117.48 }, //, offset: -0.20 },
                { text: 'pun', IPA: 'pʌn', begin: 117.86, end: 118.40 }, //, offset: -0.21 },

                { text: 'knack', IPA: 'næk', begin: 122.23, end: 122.77 },
                { text: 'neck', IPA: 'nɛk', begin: 123.14, end: 123.63 },
                { text: 'nick ', IPA: 'nɪk', begin: 124.08, end: 124.60 },
                { text: 'knock', IPA: 'nɑk', begin: 125.02, end: 125.65 } //, offset: -0.15 },
            ]
    }
    ]

export default arrStaticMasterLessons