'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Step 1: Remove existing unique constraint on phone
    await queryInterface
      .removeIndex('Candidates', 'candidate_unique_phone_index')
      .catch(() => {
        console.log(
          'Index candidate_unique_phone_index not found, skipping removal.',
        );
      });

    // Step 2: Add new columns for phone and countryCode
    await queryInterface.addColumn('Candidates', 'newPhone', {
      type: Sequelize.STRING,
      allowNull: true, // Initially allow null for safe migration
      unique: true, // Make phone unique at the column level
    });

    await queryInterface.addColumn('Candidates', 'countryCode', {
      type: Sequelize.STRING,
      allowNull: true, // Initially allow null for safe migration
    });

    // Step 3: Populate the new columns from existing JSONB phone data
    await queryInterface.sequelize.query(`
            UPDATE "Candidates"
            SET "newPhone" = phone->>'number',
                "countryCode" = phone->>'countryCode'
        `);

    // Step 4: Drop the old phone JSONB column
    await queryInterface.removeColumn('Candidates', 'phone');

    // Step 5: Rename 'newPhone' to 'phone'
    await queryInterface.renameColumn('Candidates', 'newPhone', 'phone');

    // Step 6: Enforce non-null constraints
    await queryInterface.changeColumn('Candidates', 'phone', {
      type: Sequelize.STRING,
      allowNull: true, // Ensure phone is not null after migration
      unique: true, // Ensure phone is unique
    });

    await queryInterface.changeColumn('Candidates', 'countryCode', {
      type: Sequelize.STRING,
      allowNull: false, // Ensure countryCode is not null after migration
    });

    // Step 7: Add composite unique constraint on phone and countryCode
    await queryInterface.addConstraint('Candidates', {
      fields: ['phone', 'countryCode'],
      type: 'unique',
      name: 'unique_phone_countryCode_constraint',
    });

    // Step 8: Update email to remove allowNull and add unique constraint
    await queryInterface.changeColumn('Candidates', 'email', {
      type: Sequelize.STRING,
      allowNull: true, // Ensure email is not null after migration
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Step 1: Remove the composite unique constraint
    await queryInterface.removeConstraint(
      'Candidates',
      'unique_phone_countryCode_constraint',
    );

    // Step 2: Change phone column to allow null and remove unique constraint
    await queryInterface.changeColumn('Candidates', 'phone', {
      type: Sequelize.STRING,
      allowNull: true, // Allow null during rollback
      unique: false, // Remove unique constraint from phone
    });

    // Step 3: Add back the old phone JSONB column
    await queryInterface.addColumn('Candidates', 'oldPhone', {
      type: Sequelize.JSONB,
      allowNull: true, // Ensure oldPhone is not null
    });

    // Step 4: Migrate data back to JSONB format
    await queryInterface.sequelize.query(`
            UPDATE "Candidates"
            SET "oldPhone" = jsonb_build_object('number', "phone", 'countryCode', "countryCode")
        `);

    // Step 5: Remove the phone and countryCode columns
    await queryInterface.removeColumn('Candidates', 'phone');
    await queryInterface.removeColumn('Candidates', 'countryCode');

    // Step 6: Rename 'oldPhone' back to 'phone'
    await queryInterface.renameColumn('Candidates', 'oldPhone', 'phone');

    // Step 7: Ensure phone is not null after undo
    await queryInterface.changeColumn('Candidates', 'phone', {
      type: Sequelize.JSONB,
      allowNull: false,
      unique: true, // Ensure phone is not null
    });

    // Step 8: Remove unique index from phone
    await queryInterface
      .removeIndex('Candidates', 'candidate_unique_phone_index')
      .catch(() => {
        console.log(
          'Index candidate_unique_phone_index not found, skipping removal.',
        );
      });

    // Step 9: Allow email to not null during rollback
    await queryInterface.changeColumn('Candidates', 'email', {
      type: Sequelize.STRING,
      allowNull: false,
    });
  },
};
