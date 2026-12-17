-- Owner only. Run in a private directory on synthetic rehearsals or future
-- approved local copies. Open rehearsal.sqlite first. Output counts only.
ATTACH DATABASE 'file:after.sqlite?mode=ro' AS updated;
PRAGMA main.integrity_check;
PRAGMA updated.integrity_check;
SELECT count(*) AS missing FROM (
 SELECT id,token_hash,endpoint,due,next_try,touched FROM main.device
 EXCEPT SELECT id,token_hash,endpoint,due,next_try,touched FROM updated.device);
SELECT count(*) AS extra FROM (
 SELECT id,token_hash,endpoint,due,next_try,touched FROM updated.device
 EXCEPT SELECT id,token_hash,endpoint,due,next_try,touched FROM main.device);
SELECT count(*) AS invalid_initial_rows FROM updated.device
 WHERE epoch IS NOT 0 OR revision IS NOT 0 OR op_hash IS NOT NULL OR lease IS NOT NULL OR expired IS NOT 0;
SELECT count(*) AS invalid_counts WHERE
 (SELECT count(*) FROM main.device)<>(SELECT count(*) FROM updated.device);
DETACH DATABASE updated;
