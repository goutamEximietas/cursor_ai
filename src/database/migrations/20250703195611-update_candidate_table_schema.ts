'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.sequelize.transaction(async (transaction: any) => {
      // Change currentCTC to TEXT
      await queryInterface.changeColumn(
        'Candidates',
        'currentCTC',
        {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        { transaction },
      );

      // Change expectedCTC to TEXT
      await queryInterface.changeColumn(
        'Candidates',
        'expectedCTC',
        {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        { transaction },
      );
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Optional: Only needed if you ever run `db:migrate:undo`
    await queryInterface.sequelize.transaction(async (transaction: any) => {
      await queryInterface.changeColumn(
        'Candidates',
        'currentCTC',
        { type: Sequelize.FLOAT, allowNull: true },
        { transaction },
      );
      await queryInterface.changeColumn(
        'Candidates',
        'expectedCTC',
        { type: Sequelize.FLOAT, allowNull: true },
        { transaction },
      );
    });
  },
};
