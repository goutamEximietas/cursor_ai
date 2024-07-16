'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Step 1: Create a new ENUM type with the additional value
    await queryInterface.sequelize.query(`
      CREATE TYPE "new_enum_Requisitions_requisitionStatus" AS ENUM ('PENDING', 'APPROVED', 'ACTIVE', 'CLOSED', 'REJECTED', 'CANCELLED');
    `);

    // Step 2: Alter the column to use the new ENUM type
    await queryInterface.sequelize.query(`
      ALTER TABLE "Requisitions"
      ALTER COLUMN "requisitionStatus" TYPE "new_enum_Requisitions_requisitionStatus"
      USING "requisitionStatus"::text::"new_enum_Requisitions_requisitionStatus";
    `);

    // Step 3: Drop the old ENUM type
    await queryInterface.sequelize.query(`
      DROP TYPE IF EXISTS "enum_Requisitions_requisitionStatus";
    `);
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Step 1: Create a new ENUM type without the 'CANCELLED' value
    await queryInterface.sequelize.query(`
      CREATE TYPE "enum_Requisitions_requisitionStatus" AS ENUM ('PENDING', 'APPROVED', 'ACTIVE', 'CLOSED', 'REJECTED');
    `);

    // Step 2: Alter the column to use the new ENUM type
    await queryInterface.sequelize.query(`
      ALTER TABLE "Requisitions"
      ALTER COLUMN "requisitionStatus" TYPE "enum_Requisitions_requisitionStatus"
      USING "requisitionStatus"::text::"enum_Requisitions_requisitionStatus";
    `);

    // Step 3: Drop the new ENUM type
    await queryInterface.sequelize.query(`
      DROP TYPE IF EXISTS "new_enum_Requisitions_requisitionStatus";
    `);
  },
};
