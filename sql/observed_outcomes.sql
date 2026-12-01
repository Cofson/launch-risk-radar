-- Non-destructive, read-only derived view for observed market-cap multiples.
-- This is NOT a claim about tradable profits; source coverage is incomplete.
CREATE OR REPLACE VIEW radar_observed_multipliers AS
SELECT chain,mint,pool,symbol,first_seen,last_seen,
       first_observed_mc,latest_mc,peak_observed_mc,first_alert_mc,observations,
       CASE WHEN first_observed_mc > 0
         THEN ROUND(peak_observed_mc / first_observed_mc,2)
         ELSE NULL END AS observed_multiple,
       CASE
         WHEN first_alert_mc IS NOT NULL THEN 'alerted'
         WHEN first_observed_mc BETWEEN 5000 AND 30000
              AND peak_observed_mc >= first_observed_mc * 10
              THEN 'missed_10x_observed'
         ELSE 'tracking'
       END AS outcome
FROM radar_candidates
WHERE first_observed_mc > 0;
