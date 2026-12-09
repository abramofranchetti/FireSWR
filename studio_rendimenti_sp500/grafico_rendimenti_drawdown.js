(function (global) {
    function calculateAnnualPricePerformance(monthlyPrices) {
        const observationsByYear = new Map();

        for (const observation of monthlyPrices) {
            const { date, price } = observation;
            if (!(date instanceof Date) || !Number.isFinite(date.getTime()) ||
                !Number.isFinite(price) || price <= 0) {
                continue;
            }

            const year = date.getUTCFullYear();
            if (!observationsByYear.has(year)) {
                observationsByYear.set(year, []);
            }
            observationsByYear.get(year).push({
                month: date.getUTCMonth() + 1,
                price
            });
        }

        const decemberPrices = new Map();
        for (const [year, observations] of observationsByYear) {
            const december = observations.filter(observation => observation.month === 12);
            if (december.length) {
                decemberPrices.set(year, december[december.length - 1].price);
            }
        }

        return [...observationsByYear.keys()]
            .sort((a, b) => a - b)
            .filter(year => decemberPrices.has(year) && decemberPrices.has(year - 1))
            .map(year => {
                const observations = observationsByYear.get(year);
                let peak = 0;
                let maxDrawdown = 0;

                for (const observation of observations) {
                    peak = Math.max(peak, observation.price);
                    maxDrawdown = Math.min(maxDrawdown, observation.price / peak - 1);
                }

                return {
                    year,
                    annualReturn: decemberPrices.get(year) / decemberPrices.get(year - 1) - 1,
                    maxDrawdown
                };
            });
    }

    global.buildAnnualPriceReturnsDrawdownsChart = function (canvas, monthlyPrices) {
        const annualData = calculateAnnualPricePerformance(monthlyPrices);
        if (!annualData.length) {
            throw new Error('Dati insufficienti per calcolare i rendimenti annuali S&P 500.');
        }

        const labels = annualData.map(item => String(item.year));
        return new Chart(canvas, {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Rendimento annuale (price)',
                        data: annualData.map(item => item.annualReturn * 100),
                        backgroundColor: '#153f70',
                        borderColor: '#153f70',
                        borderWidth: 1
                    },
                    {
                        type: 'line',
                        label: 'Max drawdown intra-annuale (mensile)',
                        data: annualData.map(item => item.maxDrawdown * 100),
                        showLine: false,
                        pointStyle: 'rectRot',
                        pointRadius: 5,
                        pointHoverRadius: 7,
                        pointBackgroundColor: '#43b2c2',
                        pointBorderColor: '#173949',
                        pointBorderWidth: 1
                    }
                ]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        labels: {
                            usePointStyle: true
                        }
                    },
                    title: {
                        display: true,
                        text: 'S&P 500: drawdown intra-annuali e rendimenti price per anno solare'
                    },
                    tooltip: {
                        callbacks: {
                            label: context => `${context.dataset.label}: ${context.parsed.y.toFixed(1)}%`
                        }
                    }
                },
                layout: {
                    padding: {
                        top: 8
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            autoSkip: false,
                            maxRotation: 0,
                            callback(value, index) {
                                const year = Number(this.getLabelForValue(value));
                                return index === 0 || year % 5 === 0 ? year : '';
                            }
                        },
                        title: {
                            display: true,
                            text: 'Anno'
                        }
                    },
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Variazione (%)'
                        },
                        ticks: {
                            callback: value => `${value}%`
                        }
                    }
                }
            }
        });
    };
})(window);
