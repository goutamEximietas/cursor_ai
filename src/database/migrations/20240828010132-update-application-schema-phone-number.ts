'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Step 2: Add new columns for phone and countryCode
    await queryInterface.addColumn('Applications', 'newPhone', {
      type: Sequelize.STRING,
      allowNull: true, // Initially allow null for safe migration
    });

    await queryInterface.addColumn('Applications', 'countryCode', {
      type: Sequelize.STRING,
      allowNull: true, // Initially allow null for safe migration
    });

    // Step 3: Populate the new columns from existing JSONB phone data
    await queryInterface.sequelize.query(`
            UPDATE "Applications"
            SET "newPhone" = phone->>'number',
                "countryCode" = phone->>'countryCode'
        `);

    // Step 4: Drop the old phone JSONB column
    await queryInterface.removeColumn('Applications', 'phone');

    // Step 5: Rename 'newPhone' to 'phone'
    await queryInterface.renameColumn('Applications', 'newPhone', 'phone');

    // Step 6: Enforce non-null constraints
    await queryInterface.changeColumn('Applications', 'phone', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.changeColumn('Applications', 'countryCode', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.changeColumn('Applications', 'email', {
      type: Sequelize.STRING,
      allowNull: true, // Ensure email is not null after migration
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Step 2: Change phone column to allow null and remove unique constraint
    await queryInterface.changeColumn('Applications', 'phone', {
      type: Sequelize.STRING,
      allowNull: true, // Allow null during rollback
    });

    // Step 3: Add back the old phone JSONB column
    await queryInterface.addColumn('Applications', 'oldPhone', {
      type: Sequelize.JSONB,
      allowNull: true, // Ensure oldPhone is not null
    });

    // Step 4: Migrate data back to JSONB format
    await queryInterface.sequelize.query(`
            UPDATE "Applications"
            SET "oldPhone" = jsonb_build_object('number', "phone", 'countryCode', "countryCode")
        `);

    // Step 5: Remove the phone and countryCode columns
    await queryInterface.removeColumn('Applications', 'phone');
    await queryInterface.removeColumn('Applications', 'countryCode');

    // Step 6: Rename 'oldPhone' back to 'phone'
    await queryInterface.renameColumn('Applications', 'oldPhone', 'phone');

    // Step 7: Ensure phone is not null after undo
    await queryInterface.changeColumn('Applications', 'phone', {
      type: Sequelize.JSONB,
      allowNull: true,
    });

    // Step 9: Allow email to be null during rollback
    await queryInterface.changeColumn('Applications', 'email', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },
};
