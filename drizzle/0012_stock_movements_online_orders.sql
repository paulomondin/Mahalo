ALTER TABLE `stockMovements` ADD COLUMN `orderId` int AFTER `pdvSaleId`;
ALTER TABLE `stockMovements` MODIFY COLUMN `type` enum('pdv_sale','online_order','pdv_reversal','adjustment') NOT NULL;
