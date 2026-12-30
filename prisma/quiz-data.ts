// Quiz Questions - All questions are based on content from the lessons
// Students should be able to answer these after reading the corresponding lesson

export type QuizQuestion = {
    prompt: string;
    explanation: string;
    options: { text: string; isCorrect: boolean }[];
};

export type QuizData = {
    title: string;
    forLesson: string;
    passingScore: number;
    questions: QuizQuestion[];
};

// =====================================================
// BEGINNER QUIZZES - Based on Beginner Lesson Content
// =====================================================

export const BEGINNER_QUIZZES: QuizData[] = [
    {
        title: "Stock Market Basics Quiz",
        forLesson: "What is the Stock Market?",
        passingScore: 4,
        questions: [
            {
                prompt: "Which is Asia's oldest stock exchange?",
                explanation: "The BSE was set up in 1875 and is Asia's oldest stock exchange. The NSE came in 1992.",
                options: [
                    { text: "NSE (established 1992)", isCorrect: false },
                    { text: "BSE (established 1875)", isCorrect: true },
                    { text: "Tokyo Stock Exchange", isCorrect: false },
                    { text: "Shanghai Stock Exchange", isCorrect: false }
                ]
            },
            {
                prompt: "In the Primary Market (IPO), where does the money raised go?",
                explanation: "In an IPO the company itself sells new shares, so the money goes to the company.",
                options: [
                    { text: "To existing shareholders", isCorrect: false },
                    { text: "Directly to the company", isCorrect: true },
                    { text: "To stockbrokers", isCorrect: false },
                    { text: "To SEBI", isCorrect: false }
                ]
            },
            {
                prompt: "What is the benchmark index of the NSE?",
                explanation: "The NIFTY 50 follows 50 large, heavily traded companies on the NSE. The SENSEX belongs to the BSE.",
                options: [
                    { text: "SENSEX", isCorrect: false },
                    { text: "NIFTY 50", isCorrect: true },
                    { text: "BSE 500", isCorrect: false },
                    { text: "NIFTY Bank", isCorrect: false }
                ]
            },
            {
                prompt: "What is SEBI's main role?",
                explanation: "SEBI regulates the market and protects investors. It does not set prices, which come from buyers and sellers.",
                options: [
                    { text: "Lending money to companies", isCorrect: false },
                    { text: "Setting stock prices", isCorrect: false },
                    { text: "Protecting investors and regulating markets", isCorrect: true },
                    { text: "Trading stocks on behalf of government", isCorrect: false }
                ]
            },
            {
                prompt: "What are the regular trading hours for shares in India?",
                explanation: "Regular trading runs from 9:15 AM to 3:30 PM, Monday to Friday, after a short pre-open session.",
                options: [
                    { text: "9:00 AM - 4:00 PM", isCorrect: false },
                    { text: "9:15 AM - 3:30 PM", isCorrect: true },
                    { text: "10:00 AM - 3:00 PM", isCorrect: false },
                    { text: "9:30 AM - 4:30 PM", isCorrect: false }
                ]
            },
            {
                prompt: "In the Secondary Market, does the company receive money when shares are traded?",
                explanation: "In the secondary market investors trade with each other. The company was paid once, when it first sold the shares.",
                options: [
                    { text: "Yes, company gets a commission", isCorrect: false },
                    { text: "Yes, company gets the full amount", isCorrect: false },
                    { text: "No, company gets nothing", isCorrect: true },
                    { text: "Company gets 50%", isCorrect: false }
                ]
            }
        ]
    },
    {
        title: "Stocks & Shares Quiz",
        forLesson: "Understanding Stocks & Shares",
        passingScore: 4,
        questions: [
            {
                prompt: "Which shares usually have voting rights?",
                explanation: "Equity shares normally carry one vote each. Preference shares usually carry none, but are paid their dividend first.",
                options: [
                    { text: "Preference Shares only", isCorrect: false },
                    { text: "Equity Shares only", isCorrect: true },
                    { text: "Both equally", isCorrect: false },
                    { text: "Neither has voting rights", isCorrect: false }
                ]
            },
            {
                prompt: "How is market capitalisation worked out?",
                explanation: "Market cap is the price of one share times all the shares that exist. It is what the whole company costs.",
                options: [
                    { text: "Price × Volume", isCorrect: false },
                    { text: "Price × Total Shares Outstanding", isCorrect: true },
                    { text: "Revenue × P/E Ratio", isCorrect: false },
                    { text: "Profit × Number of Investors", isCorrect: false }
                ]
            },
            {
                prompt: "Which companies count as large-cap in India?",
                explanation: "SEBI ranks companies by market cap. The first 100 are large-cap, the next 150 are mid-cap, and the rest are small-cap.",
                options: [
                    { text: "Any company worth over ₹1,000 crore", isCorrect: false },
                    { text: "The 100 largest by market cap", isCorrect: true },
                    { text: "The 250 largest by market cap", isCorrect: false },
                    { text: "Only companies in the NIFTY 50", isCorrect: false }
                ]
            },
            {
                prompt: "What kind of dividend do preference shares pay?",
                explanation: "Preference shares pay a fixed rate, before anything goes to equity shareholders.",
                options: [
                    { text: "Variable based on profits", isCorrect: false },
                    { text: "Fixed rate dividend", isCorrect: true },
                    { text: "No dividend", isCorrect: false },
                    { text: "Same as equity shares", isCorrect: false }
                ]
            },
            {
                prompt: "A share has a bid of ₹1,678 and an ask of ₹1,680. What is the ₹2 between them?",
                explanation: "The spread is the ask minus the bid. The narrower it is, the cheaper the share is to trade.",
                options: [
                    { text: "The day's price range", isCorrect: false },
                    { text: "Ask Price minus Bid Price", isCorrect: true },
                    { text: "Total shares traded", isCorrect: false },
                    { text: "Commission charged", isCorrect: false }
                ]
            },
            {
                prompt: "What are the three ways to make money from stocks?",
                explanation: "A share can earn you money by rising in price, by paying dividends, or through bonus shares.",
                options: [
                    { text: "Trading, Options, Futures", isCorrect: false },
                    { text: "Dividends, Interest, Rent", isCorrect: false },
                    { text: "Capital Appreciation, Dividends, Bonus Shares", isCorrect: true },
                    { text: "Day Trading, Swing Trading, Position Trading", isCorrect: false }
                ]
            }
        ]
    },
    {
        title: "Buying & Selling Stocks Quiz",
        forLesson: "How to Buy & Sell Stocks",
        passingScore: 4,
        questions: [
            {
                prompt: "How many accounts do you need to trade stocks?",
                explanation: "You need a bank account for cash, a trading account for orders and a demat account to hold the shares.",
                options: [
                    { text: "1 account", isCorrect: false },
                    { text: "2 accounts", isCorrect: false },
                    { text: "3 accounts", isCorrect: true },
                    { text: "4 accounts", isCorrect: false }
                ]
            },
            {
                prompt: "What is a demat account for?",
                explanation: "A demat account holds your shares electronically. Orders go through the trading account.",
                options: [
                    { text: "Placing buy/sell orders", isCorrect: false },
                    { text: "Holding shares electronically", isCorrect: true },
                    { text: "Storing physical share certificates", isCorrect: false },
                    { text: "Transferring money to broker", isCorrect: false }
                ]
            },
            {
                prompt: "How long do share trades take to settle in India?",
                explanation: "India settles on T+1: shares and money change hands one working day after the trade.",
                options: [
                    { text: "T+0 (same day)", isCorrect: false },
                    { text: "T+1 (next working day)", isCorrect: true },
                    { text: "T+2 (two days)", isCorrect: false },
                    { text: "T+3 (three days)", isCorrect: false }
                ]
            },
            {
                prompt: "When should you use a Market Order?",
                explanation: "A market order fills at once at the best price available. A limit order waits for your price.",
                options: [
                    { text: "When you have a target price", isCorrect: false },
                    { text: "When you must buy/sell immediately", isCorrect: true },
                    { text: "When you want to wait for better price", isCorrect: false },
                    { text: "Only for large orders", isCorrect: false }
                ]
            },
            {
                prompt: "What is a stop-loss order for?",
                explanation: "A stop-loss sells once the price reaches a level you chose, which limits a loss or locks in part of a gain.",
                options: [
                    { text: "To guarantee profits", isCorrect: false },
                    { text: "To limit losses and protect profits", isCorrect: true },
                    { text: "To get better prices", isCorrect: false },
                    { text: "To avoid brokerage charges", isCorrect: false }
                ]
            },
            {
                prompt: "What is the approximate STT (Securities Transaction Tax) on delivery trades?",
                explanation: "STT on delivery trades is 0.1% of the value when you buy and 0.1% when you sell.",
                options: [
                    { text: "0.01%", isCorrect: false },
                    { text: "0.1%", isCorrect: true },
                    { text: "1%", isCorrect: false },
                    { text: "0.5%", isCorrect: false }
                ]
            }
        ]
    }
];

// =====================================================
// INTERMEDIATE QUIZZES
// =====================================================

export const INTERMEDIATE_QUIZZES: QuizData[] = [
    {
        title: "Technical Analysis Quiz",
        forLesson: "Introduction to Technical Analysis",
        passingScore: 6,
        questions: [
            {
                prompt: "What is the first assumption of technical analysis?",
                explanation: "Technical analysis assumes that everything known is already in the price.",
                options: [
                    { text: "Fundamentals matter most", isCorrect: false },
                    { text: "Market discounts everything", isCorrect: true },
                    { text: "History never repeats", isCorrect: false },
                    { text: "Random price movements", isCorrect: false }
                ]
            },
            {
                prompt: "What is a Support Level?",
                explanation: "Support is a price at which buyers have tended to step in, like a floor.",
                options: [
                    { text: "Price where selling is strong (ceiling)", isCorrect: false },
                    { text: "Price where buying is strong (floor)", isCorrect: true },
                    { text: "The average price of the day", isCorrect: false },
                    { text: "The opening price", isCorrect: false }
                ]
            },
            {
                prompt: "What defines an uptrend?",
                explanation: "In an uptrend each high and each low is above the one before.",
                options: [
                    { text: "Lower highs and lower lows", isCorrect: false },
                    { text: "Higher highs and higher lows", isCorrect: true },
                    { text: "Prices moving sideways", isCorrect: false },
                    { text: "Random price movements", isCorrect: false }
                ]
            },
            {
                prompt: "What does rising price + rising volume signal?",
                explanation: "Chartists read rising prices with rising volume as a sign that many buyers agree.",
                options: [
                    { text: "Weak trend, be cautious", isCorrect: false },
                    { text: "Strong uptrend (buy signal)", isCorrect: true },
                    { text: "Strong downtrend (sell signal)", isCorrect: false },
                    { text: "No clear signal", isCorrect: false }
                ]
            },
            {
                prompt: "What does a green candlestick show?",
                explanation: "Green means the price closed above where it opened.",
                options: [
                    { text: "Close is less than Open", isCorrect: false },
                    { text: "Close is greater than Open", isCorrect: true },
                    { text: "High volume day", isCorrect: false },
                    { text: "Support level", isCorrect: false }
                ]
            },
            {
                prompt: "What happens when support breaks?",
                explanation: "Once a floor breaks, people who bought there often sell when the price returns, so it can become a ceiling.",
                options: [
                    { text: "It disappears completely", isCorrect: false },
                    { text: "It often becomes resistance", isCorrect: true },
                    { text: "It becomes stronger support", isCorrect: false },
                    { text: "Price immediately reverses", isCorrect: false }
                ]
            },
            {
                prompt: "What is a resistance level?",
                explanation: "Resistance is a price at which sellers have tended to step in, like a ceiling.",
                options: [
                    { text: "Price where buying is strong", isCorrect: false },
                    { text: "Price where selling is strong", isCorrect: true },
                    { text: "The day's high price", isCorrect: false },
                    { text: "The average closing price", isCorrect: false }
                ]
            },
            {
                prompt: "What does a rising price with falling volume suggest?",
                explanation: "If fewer shares trade as the price rises, fewer buyers are behind the move, so chartists are cautious.",
                options: [
                    { text: "Strong buy signal", isCorrect: false },
                    { text: "Strong sell signal", isCorrect: false },
                    { text: "Weak uptrend - be cautious", isCorrect: true },
                    { text: "No significance", isCorrect: false }
                ]
            }
        ]
    }
];

// =====================================================
// ADVANCED QUIZZES
// =====================================================

export const ADVANCED_QUIZZES: QuizData[] = [
    {
        title: "Futures Trading Quiz",
        forLesson: "Futures Trading",
        passingScore: 8,
        questions: [
            {
                prompt: "What is a Futures Contract?",
                explanation: "Both sides agree today on a price for a trade that happens on a set future date.",
                options: [
                    { text: "A loan from the broker", isCorrect: false },
                    { text: "A contract to buy/sell at predetermined price on future date", isCorrect: true },
                    { text: "A type of stock", isCorrect: false },
                    { text: "A mutual fund", isCorrect: false }
                ]
            },
            {
                prompt: "What is the lot size of Nifty futures from January 2026?",
                explanation: "One Nifty contract covers 65 units from January 2026. The exchange changes lot sizes from time to time.",
                options: [
                    { text: "25 units", isCorrect: false },
                    { text: "65 units", isCorrect: true },
                    { text: "75 units", isCorrect: false },
                    { text: "100 units", isCorrect: false }
                ]
            },
            {
                prompt: "When is the expiry day for futures contracts?",
                explanation: "NSE monthly contracts expire on the last Tuesday of the month. Until August 2025 it was the last Thursday.",
                options: [
                    { text: "Last Friday of month", isCorrect: false },
                    { text: "Last Tuesday of month", isCorrect: true },
                    { text: "First Monday of month", isCorrect: false },
                    { text: "15th of every month", isCorrect: false }
                ]
            },
            {
                prompt: "A ₹16,25,000 contract needs ₹2,50,000 of margin. What is the leverage?",
                explanation: "₹16,25,000 divided by ₹2,50,000 is 6.5, so each 1% move in the index is 6.5% of your margin.",
                options: [
                    { text: "2x", isCorrect: false },
                    { text: "5x", isCorrect: false },
                    { text: "6.5x", isCorrect: true },
                    { text: "10x", isCorrect: false }
                ]
            },
            {
                prompt: "What is Mark-to-Market (MTM)?",
                explanation: "Each day your position is valued at the closing price, and the gain or loss moves in or out of your account in cash.",
                options: [
                    { text: "Monthly settlement", isCorrect: false },
                    { text: "Settlement only at expiry", isCorrect: false },
                    { text: "Daily profit/loss settlement in cash", isCorrect: true },
                    { text: "No settlement required", isCorrect: false }
                ]
            },
            {
                prompt: "Nifty rises from 25,000 to 25,450. What does one lot of 65 gain?",
                explanation: "The rise is 450 points, and 450 times 65 is ₹29,250.",
                options: [
                    { text: "₹450", isCorrect: false },
                    { text: "₹29,250", isCorrect: true },
                    { text: "₹58,500", isCorrect: false },
                    { text: "₹2,925", isCorrect: false }
                ]
            },
            {
                prompt: "How much of your capital do common risk rules let you lose on one trade?",
                explanation: "Risking 1% to 2% on each trade means a long run of losses still leaves you most of your money.",
                options: [
                    { text: "5-10%", isCorrect: false },
                    { text: "1-2%", isCorrect: true },
                    { text: "10-20%", isCorrect: false },
                    { text: "50%", isCorrect: false }
                ]
            },
            {
                prompt: "What can you short to protect a stock portfolio?",
                explanation: "A short futures position gains when the index falls, which offsets the loss on the shares.",
                options: [
                    { text: "Gold", isCorrect: false },
                    { text: "More stocks", isCorrect: false },
                    { text: "Nifty Futures", isCorrect: true },
                    { text: "Bonds", isCorrect: false }
                ]
            },
            {
                prompt: "About how much margin does an index futures contract need?",
                explanation: "Index futures usually need around 15% of the contract value. Volatile single stocks need more.",
                options: [
                    { text: "About 1%", isCorrect: false },
                    { text: "About 15%", isCorrect: true },
                    { text: "About 60%", isCorrect: false },
                    { text: "100%", isCorrect: false }
                ]
            },
            {
                prompt: "If underlying moves +5%, what is the futures trader's return with 6x leverage?",
                explanation: "Leverage multiplies the move: 5% times 6 is 30%. A 5% fall would lose 30% in the same way.",
                options: [
                    { text: "+5%", isCorrect: false },
                    { text: "+15%", isCorrect: false },
                    { text: "+30%", isCorrect: true },
                    { text: "+60%", isCorrect: false }
                ]
            }
        ]
    }
];

export const ALL_QUIZZES = [...BEGINNER_QUIZZES, ...INTERMEDIATE_QUIZZES, ...ADVANCED_QUIZZES];
